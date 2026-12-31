import { getErrorMessage, isAbortError } from "@utils/error";
import { File } from "expo-file-system";

import { driveJsonRequest } from "./client";
import {
  DRIVE_RETRY_BASE_DELAY_MS,
  DRIVE_RETRY_MAX_ATTEMPTS,
} from "./config";
import {
  DriveErrorPayloadSchema,
  DriveFileListResponseSchema,
  DriveFileSchema,
} from "./schemas";
import type { DriveApiError, DriveFile, DriveResult } from "./types";

export const DRIVE_UPLOAD_API_BASE_URL = "https://www.googleapis.com/upload/drive/v3";

export const RESUMABLE_UPLOAD_THRESHOLD_BYTES = 5 * 1024 * 1024; // 5 MB
export const RESUMABLE_CHUNK_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB (multiple of 256 KB)

const DRIVE_UPLOAD_RESPONSE_FIELDS =
  "id,name,mimeType,size,createdTime,modifiedTime,md5Checksum,thumbnailLink,trashed,parents,owners(displayName,emailAddress,me)";

const RETRYABLE_UPLOAD_STATUS_CODES = new Set<number>([429, 500, 502, 503, 504]);
const MAX_DEDUP_SCAN_PAGES = 3;
const DEDUP_SCAN_PAGE_SIZE = 100;

export type DuplicateMatchReason = "md5" | "name_and_size";

export type DuplicateCheckResult =
  | {
      isDuplicate: true;
      matchReason: DuplicateMatchReason;
      existingFile: DriveFile;
    }
  | {
      isDuplicate: false;
    };

export interface FindDuplicateDriveFileParams {
  folderId: string;
  name: string;
  sizeBytes: number;
  md5Checksum: string | null;
  signal?: AbortSignal;
  getAccessToken: () => Promise<string | null>;
  onUnauthorized?: (reason: string) => void;
}

export interface UploadProgressInfo {
  bytesUploaded: number;
  totalBytes: number;
  progress: number;
}

export interface UploadFileToDriveParams {
  folderId: string;
  localUri: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  existingSessionUri?: string | null;
  signal?: AbortSignal;
  getAccessToken: () => Promise<string | null>;
  onUnauthorized?: (reason: string) => void;
  onSessionUri?: (sessionUri: string) => void;
  onProgress?: (info: UploadProgressInfo) => void;
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function parseSize(rawSize: string | undefined): number | null {
  if (!rawSize) {
    return null;
  }
  const parsed = Number.parseInt(rawSize, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function mapUploadHttpError(status: number, rawBody: unknown): DriveApiError {
  const parsed = DriveErrorPayloadSchema.safeParse(rawBody);
  const apiMessage = parsed.success ? parsed.data.error.message : undefined;
  const apiReason = parsed.success ? parsed.data.error.errors?.[0]?.reason : undefined;

  if (status === 401) {
    return {
      kind: "unauthorized",
      statusCode: 401,
      message: 'Phiên đăng nhập Google đã hết hạn. Vui lòng bấm "Đăng nhập lại".',
      detail: apiMessage,
    };
  }

  if (status === 403) {
    if (apiReason === "rateLimitExceeded" || apiReason === "userRateLimitExceeded") {
      return {
        kind: "rate_limited",
        statusCode: 403,
        message: "Google Drive tạm thời giới hạn lượt tải lên. Vui lòng thử lại sau ít phút.",
        detail: apiMessage,
      };
    }
    return {
      kind: "forbidden",
      statusCode: 403,
      message:
        "Tài khoản không có quyền tải tệp lên thư mục gia đình này. Cần quyền Editor trên Google Drive.",
      detail: apiMessage,
    };
  }

  if (status === 404) {
    return {
      kind: "not_found",
      statusCode: 404,
      message: "Không tìm thấy thư mục đích trên Google Drive. Vui lòng kiểm tra lại cấu hình.",
      detail: apiMessage,
    };
  }

  if (status === 429) {
    return {
      kind: "rate_limited",
      statusCode: 429,
      message: "Quá nhiều yêu cầu tải lên. Vui lòng bấm Thử lại sau giây lát.",
      detail: apiMessage,
    };
  }

  if (status >= 500) {
    return {
      kind: "server_error",
      statusCode: status,
      message: "Máy chủ Google Drive đang bận. Vui lòng bấm Thử lại.",
      detail: apiMessage,
    };
  }

  return {
    kind: "unknown",
    statusCode: status,
    message: apiMessage ?? `Tải tệp lên thất bại (HTTP ${status}).`,
    detail: apiMessage,
  };
}

function parseCommittedByteOffset(rangeHeader: string | null): number {
  if (!rangeHeader) {
    return 0;
  }
  const match = /bytes=\d+-(\d+)/i.exec(rangeHeader);
  if (!match?.[1]) {
    return 0;
  }
  const lastByte = Number.parseInt(match[1], 10);
  if (!Number.isFinite(lastByte) || lastByte < 0) {
    return 0;
  }
  return lastByte + 1;
}

function readChunkBytes(localUri: string, offset: number, length: number): Uint8Array<ArrayBuffer> {
  const file = new File(localUri);
  const handle = file.open();
  try {
    handle.offset = offset;
    return handle.readBytes(length);
  } finally {
    handle.close();
  }
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  fileBytes: Uint8Array,
  mimeType: string,
): { body: Uint8Array<ArrayBuffer>; contentType: string } {
  const boundary = `family_memories_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const encoder = new TextEncoder();

  const part1 = encoder.encode(
    `--${boundary}\r\n` +
      "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${mimeType}\r\n\r\n`,
  );
  const part2 = encoder.encode(`\r\n--${boundary}--`);

  const combined = new Uint8Array(part1.byteLength + fileBytes.byteLength + part2.byteLength);
  combined.set(part1, 0);
  combined.set(fileBytes, part1.byteLength);
  combined.set(part2, part1.byteLength + fileBytes.byteLength);

  return {
    body: combined,
    contentType: `multipart/related; boundary=${boundary}`,
  };
}

function checkFileMatch(
  candidate: DriveFile,
  targetName: string,
  targetSizeBytes: number,
  targetMd5: string | null,
): DuplicateMatchReason | null {
  if (candidate.trashed) {
    return null;
  }

  if (
    targetMd5 &&
    candidate.md5Checksum &&
    candidate.md5Checksum.toLowerCase() === targetMd5.toLowerCase()
  ) {
    return "md5";
  }

  const candidateSize = parseSize(candidate.size);
  if (
    candidate.name.toLowerCase() === targetName.toLowerCase() &&
    candidateSize !== null &&
    candidateSize === targetSizeBytes
  ) {
    return "name_and_size";
  }

  return null;
}

export async function findDuplicateDriveFile(
  params: FindDuplicateDriveFileParams,
): Promise<DriveResult<DuplicateCheckResult>> {
  const { folderId, name, sizeBytes, md5Checksum, signal, getAccessToken, onUnauthorized } = params;
  const escapedParent = escapeDriveQueryValue(folderId);
  const escapedName = escapeDriveQueryValue(name);

  // Fast path: check files with the exact same name in the target subfolder
  const nameQuery = `'${escapedParent}' in parents and name = '${escapedName}' and trashed = false`;
  const byNameResult = await driveJsonRequest(
    {
      path: "/files",
      query: {
        q: nameQuery,
        fields: "files(id,name,mimeType,size,md5Checksum,createdTime,trashed)",
        pageSize: 20,
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
      },
      signal,
      getAccessToken,
      onUnauthorized,
    },
    DriveFileListResponseSchema,
  );

  if (!byNameResult.ok) {
    return byNameResult;
  }

  for (const file of byNameResult.data.files) {
    const matchReason = checkFileMatch(file, name, sizeBytes, md5Checksum);
    if (matchReason) {
      return {
        ok: true,
        data: { isDuplicate: true, matchReason, existingFile: file },
      };
    }
  }

  // Secondary check: if we have an MD5 checksum, scan recent files in the folder to catch renamed duplicates
  if (md5Checksum) {
    let pageToken: string | undefined;
    for (let page = 0; page < MAX_DEDUP_SCAN_PAGES; page += 1) {
      const scanResult = await driveJsonRequest(
        {
          path: "/files",
          query: {
            q: `'${escapedParent}' in parents and trashed = false`,
            fields: "nextPageToken,files(id,name,mimeType,size,md5Checksum,createdTime,trashed)",
            orderBy: "createdTime desc",
            pageSize: DEDUP_SCAN_PAGE_SIZE,
            pageToken,
            supportsAllDrives: true,
            includeItemsFromAllDrives: true,
          },
          signal,
          getAccessToken,
          onUnauthorized,
        },
        DriveFileListResponseSchema,
      );

      if (!scanResult.ok) {
        return scanResult;
      }

      for (const file of scanResult.data.files) {
        const matchReason = checkFileMatch(file, name, sizeBytes, md5Checksum);
        if (matchReason) {
          return {
            ok: true,
            data: { isDuplicate: true, matchReason, existingFile: file },
          };
        }
      }

      if (!scanResult.data.nextPageToken) {
        break;
      }
      pageToken = scanResult.data.nextPageToken;
    }
  }

  return { ok: true, data: { isDuplicate: false } };
}

async function uploadMultipartSmallFile(
  params: UploadFileToDriveParams,
  accessToken: string,
): Promise<DriveResult<DriveFile>> {
  const { folderId, localUri, name, mimeType, sizeBytes, signal, onUnauthorized, onProgress } =
    params;

  let fileBytes: Uint8Array<ArrayBuffer>;
  try {
    const file = new File(localUri);
    fileBytes = await file.bytes();
  } catch (error: unknown) {
    return {
      ok: false,
      error: {
        kind: "unknown",
        message: "Không thể đọc tệp từ bộ nhớ máy.",
        detail: getErrorMessage(error),
      },
    };
  }

  const metadata = {
    name,
    mimeType,
    parents: [folderId],
  };

  const multipart = buildMultipartBody(metadata, fileBytes, mimeType);
  const url = `${DRIVE_UPLOAD_API_BASE_URL}/files?uploadType=multipart&fields=${encodeURIComponent(DRIVE_UPLOAD_RESPONSE_FIELDS)}&supportsAllDrives=true`;

  for (let attempt = 0; attempt < DRIVE_RETRY_MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: "POST",
        signal,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": multipart.contentType,
        },
        body: multipart.body,
      });

      const responseJson: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        if (
          RETRYABLE_UPLOAD_STATUS_CODES.has(response.status) &&
          attempt < DRIVE_RETRY_MAX_ATTEMPTS - 1
        ) {
          await sleep(DRIVE_RETRY_BASE_DELAY_MS * 2 ** attempt);
          continue;
        }
        const mapped = mapUploadHttpError(response.status, responseJson);
        if (mapped.kind === "unauthorized") {
          onUnauthorized?.(mapped.message);
        }
        return { ok: false, error: mapped };
      }

      const parsed = DriveFileSchema.safeParse(responseJson);
      if (!parsed.success) {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            statusCode: response.status,
            message: "Phản hồi tải lên từ Google Drive không hợp lệ.",
          },
        };
      }

      onProgress?.({ bytesUploaded: sizeBytes, totalBytes: sizeBytes, progress: 1 });
      return { ok: true, data: parsed.data };
    } catch (error: unknown) {
      if (isAbortError(error)) {
        return {
          ok: false,
          error: { kind: "unknown", message: "Đã hủy tải lên." },
        };
      }

      if (attempt < DRIVE_RETRY_MAX_ATTEMPTS - 1) {
        await sleep(DRIVE_RETRY_BASE_DELAY_MS * 2 ** attempt);
        continue;
      }

      return {
        ok: false,
        error: {
          kind: "network_error",
          message: "Không thể kết nối tới Google Drive để tải tệp lên.",
          detail: getErrorMessage(error),
        },
      };
    }
  }

  return {
    ok: false,
    error: { kind: "unknown", message: "Tải tệp lên thất bại." },
  };
}

async function initResumableSession(
  params: UploadFileToDriveParams,
  accessToken: string,
): Promise<DriveResult<string>> {
  const { folderId, name, mimeType, sizeBytes, signal, onUnauthorized } = params;
  const url = `${DRIVE_UPLOAD_API_BASE_URL}/files?uploadType=resumable&fields=${encodeURIComponent(DRIVE_UPLOAD_RESPONSE_FIELDS)}&supportsAllDrives=true`;

  try {
    const response = await fetch(url, {
      method: "POST",
      signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mimeType,
        "X-Upload-Content-Length": String(sizeBytes),
      },
      body: JSON.stringify({
        name,
        mimeType,
        parents: [folderId],
      }),
    });

    if (!response.ok) {
      const responseJson: unknown = await response.json().catch(() => null);
      const mapped = mapUploadHttpError(response.status, responseJson);
      if (mapped.kind === "unauthorized") {
        onUnauthorized?.(mapped.message);
      }
      return { ok: false, error: mapped };
    }

    const location = response.headers.get("location") ?? response.headers.get("Location");
    if (!location) {
      return {
        ok: false,
        error: {
          kind: "unknown",
          message: "Google Drive không trả về phiên tải lên resumable.",
        },
      };
    }

    return { ok: true, data: location };
  } catch (error: unknown) {
    if (isAbortError(error)) {
      return { ok: false, error: { kind: "unknown", message: "Đã hủy tải lên." } };
    }
    return {
      ok: false,
      error: {
        kind: "network_error",
        message: "Không thể khởi tạo phiên tải lên Google Drive.",
        detail: getErrorMessage(error),
      },
    };
  }
}

async function queryResumableStatus(
  sessionUri: string,
  totalBytes: number,
  signal?: AbortSignal,
): Promise<
  | { status: "completed"; file: DriveFile }
  | { status: "incomplete"; nextOffset: number }
  | { status: "expired" }
  | { status: "error"; error: DriveApiError }
> {
  try {
    const response = await fetch(sessionUri, {
      method: "PUT",
      signal,
      headers: {
        "Content-Range": `bytes */${totalBytes}`,
      },
    });

    if (response.status === 200 || response.status === 201) {
      const json: unknown = await response.json().catch(() => null);
      const parsed = DriveFileSchema.safeParse(json);
      if (parsed.success) {
        return { status: "completed", file: parsed.data };
      }
      return {
        status: "error",
        error: {
          kind: "validation_error",
          statusCode: response.status,
          message: "Phản hồi hoàn tất tải lên không hợp lệ.",
        },
      };
    }

    if (response.status === 308) {
      const nextOffset = parseCommittedByteOffset(response.headers.get("range"));
      return { status: "incomplete", nextOffset };
    }

    if (response.status === 404 || response.status === 410) {
      return { status: "expired" };
    }

    const json: unknown = await response.json().catch(() => null);
    return { status: "error", error: mapUploadHttpError(response.status, json) };
  } catch (error: unknown) {
    return {
      status: "error",
      error: {
        kind: "network_error",
        message: "Không thể kiểm tra tiến độ tải lên.",
        detail: getErrorMessage(error),
      },
    };
  }
}

async function uploadResumableLargeFile(
  params: UploadFileToDriveParams,
  accessToken: string,
): Promise<DriveResult<DriveFile>> {
  const {
    localUri,
    mimeType,
    sizeBytes,
    existingSessionUri,
    signal,
    onUnauthorized,
    onSessionUri,
    onProgress,
  } = params;

  let sessionUri = existingSessionUri ?? null;
  let offset = 0;

  if (sessionUri) {
    const statusResult = await queryResumableStatus(sessionUri, sizeBytes, signal);
    if (statusResult.status === "completed") {
      onProgress?.({ bytesUploaded: sizeBytes, totalBytes: sizeBytes, progress: 1 });
      return { ok: true, data: statusResult.file };
    }
    if (statusResult.status === "incomplete") {
      offset = statusResult.nextOffset;
      onProgress?.({
        bytesUploaded: offset,
        totalBytes: sizeBytes,
        progress: sizeBytes > 0 ? offset / sizeBytes : 0,
      });
    } else if (statusResult.status === "expired") {
      sessionUri = null;
      offset = 0;
    } else {
      return { ok: false, error: statusResult.error };
    }
  }

  if (!sessionUri) {
    const initResult = await initResumableSession(params, accessToken);
    if (!initResult.ok) {
      return initResult;
    }
    sessionUri = initResult.data;
    onSessionUri?.(sessionUri);
  }

  while (offset < sizeBytes) {
    const chunkLength = Math.min(RESUMABLE_CHUNK_SIZE_BYTES, sizeBytes - offset);
    const endByte = offset + chunkLength - 1;

    let chunkBytes: Uint8Array<ArrayBuffer>;
    try {
      chunkBytes = readChunkBytes(localUri, offset, chunkLength);
    } catch (error: unknown) {
      return {
        ok: false,
        error: {
          kind: "unknown",
          message: "Không thể đọc dữ liệu tệp để tải lên.",
          detail: getErrorMessage(error),
        },
      };
    }

    let chunkSucceeded = false;
    let lastError: DriveApiError | null = null;

    for (let attempt = 0; attempt < DRIVE_RETRY_MAX_ATTEMPTS; attempt += 1) {
      try {
        const response = await fetch(sessionUri, {
          method: "PUT",
          signal,
          headers: {
            "Content-Type": mimeType,
            "Content-Range": `bytes ${offset}-${endByte}/${sizeBytes}`,
          },
          body: chunkBytes,
        });

        if (response.status === 200 || response.status === 201) {
          const responseJson: unknown = await response.json().catch(() => null);
          const parsed = DriveFileSchema.safeParse(responseJson);
          if (!parsed.success) {
            return {
              ok: false,
              error: {
                kind: "validation_error",
                statusCode: response.status,
                message: "Phản hồi hoàn tất tải lên từ Google Drive không hợp lệ.",
              },
            };
          }
          onProgress?.({ bytesUploaded: sizeBytes, totalBytes: sizeBytes, progress: 1 });
          return { ok: true, data: parsed.data };
        }

        if (response.status === 308) {
          const rangeOffset = parseCommittedByteOffset(response.headers.get("range"));
          offset = rangeOffset > offset ? rangeOffset : offset + chunkLength;
          onProgress?.({
            bytesUploaded: offset,
            totalBytes: sizeBytes,
            progress: sizeBytes > 0 ? Math.min(offset / sizeBytes, 0.99) : 0,
          });
          chunkSucceeded = true;
          break;
        }

        const responseJson: unknown = await response.json().catch(() => null);
        if (
          RETRYABLE_UPLOAD_STATUS_CODES.has(response.status) &&
          attempt < DRIVE_RETRY_MAX_ATTEMPTS - 1
        ) {
          await sleep(DRIVE_RETRY_BASE_DELAY_MS * 2 ** attempt);
          continue;
        }

        const mapped = mapUploadHttpError(response.status, responseJson);
        if (mapped.kind === "unauthorized") {
          onUnauthorized?.(mapped.message);
        }
        return { ok: false, error: mapped };
      } catch (error: unknown) {
        if (isAbortError(error)) {
          return { ok: false, error: { kind: "unknown", message: "Đã hủy tải lên." } };
        }
        lastError = {
          kind: "network_error",
          message: "Mất kết nối khi tải tệp lớn lên Google Drive. Bấm Thử lại để tiếp tục.",
          detail: getErrorMessage(error),
        };
        if (attempt < DRIVE_RETRY_MAX_ATTEMPTS - 1) {
          await sleep(DRIVE_RETRY_BASE_DELAY_MS * 2 ** attempt);
          continue;
        }
      }
    }

    if (!chunkSucceeded) {
      return {
        ok: false,
        error: lastError ?? {
          kind: "unknown",
          message: "Tải tệp lớn lên thất bại. Bấm Thử lại để tiếp tục.",
        },
      };
    }
  }

  return {
    ok: false,
    error: {
      kind: "unknown",
      message: "Tải lên kết thúc nhưng chưa nhận được phản hồi xác nhận từ Google Drive.",
    },
  };
}

export async function uploadFileToDrive(
  params: UploadFileToDriveParams,
): Promise<DriveResult<DriveFile>> {
  const { sizeBytes, existingSessionUri, getAccessToken, onUnauthorized } = params;

  const accessToken = await getAccessToken();
  if (!accessToken) {
    const message = "Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại.";
    onUnauthorized?.(message);
    return {
      ok: false,
      error: {
        kind: "unauthorized",
        statusCode: 401,
        message,
      },
    };
  }

  const shouldUseResumable =
    Boolean(existingSessionUri) || sizeBytes > RESUMABLE_UPLOAD_THRESHOLD_BYTES;

  if (shouldUseResumable) {
    return uploadResumableLargeFile(params, accessToken);
  }

  return uploadMultipartSmallFile(params, accessToken);
}
