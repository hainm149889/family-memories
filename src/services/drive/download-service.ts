import { getErrorMessage, isAbortError } from "@utils/error";
import { Directory, File, Paths } from "expo-file-system";

import { DRIVE_API_BASE_URL } from "./config";
import type { DriveResult } from "./types";

const MEDIA_CACHE_FOLDER_NAME = "family_memories_media";

export interface MediaCacheStats {
  fileCount: number;
  totalBytes: number;
}

export interface DownloadedDriveFile {
  uri: string;
  sizeBytes: number;
  fromCache: boolean;
}

export interface DownloadDriveFileParams {
  driveFileId: string;
  fileName: string;
  expectedSizeBytes?: number;
  forceRefresh?: boolean;
  getAccessToken: () => Promise<string | null>;
  onUnauthorized?: (reason: string) => void;
}

function sanitizeFileName(fileName: string): string {
  const cleaned = fileName
    .trim()
    .replace(/[\/\\?%*:|"<>]/g, "_")
    .replace(/\s+/g, "_");
  return cleaned.length > 0 ? cleaned.slice(0, 120) : "media_file";
}

function ensureMediaCacheDirectory(): Directory {
  const dir = new Directory(Paths.cache, MEDIA_CACHE_FOLDER_NAME);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

export function buildCachedMediaFile(driveFileId: string, fileName: string): File {
  const dir = ensureMediaCacheDirectory();
  const safeId = driveFileId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeName = sanitizeFileName(fileName);
  return new File(dir, `${safeId}_${safeName}`);
}

export function getCachedMediaFileInfo(
  driveFileId: string,
  fileName: string,
): { uri: string; sizeBytes: number } | null {
  try {
    const file = buildCachedMediaFile(driveFileId, fileName);
    if (!file.exists) {
      return null;
    }
    const info = file.info();
    const sizeBytes = typeof info.size === "number" ? info.size : 0;
    if (sizeBytes <= 0) {
      return null;
    }
    return { uri: file.uri, sizeBytes };
  } catch {
    return null;
  }
}

export function getDriveMediaUrl(driveFileId: string): string {
  return `${DRIVE_API_BASE_URL}/files/${encodeURIComponent(driveFileId)}?alt=media`;
}

export function getDriveMediaCacheStats(): MediaCacheStats {
  try {
    const dir = new Directory(Paths.cache, MEDIA_CACHE_FOLDER_NAME);
    if (!dir.exists) {
      return { fileCount: 0, totalBytes: 0 };
    }

    const entries = dir.list();
    let fileCount = 0;
    let totalBytes = 0;

    for (const entry of entries) {
      if (entry instanceof File && entry.exists) {
        fileCount += 1;
        totalBytes += typeof entry.size === "number" ? entry.size : 0;
      }
    }

    return { fileCount, totalBytes };
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }
}

export async function clearDriveMediaCache(): Promise<MediaCacheStats> {
  const before = getDriveMediaCacheStats();
  try {
    const dir = new Directory(Paths.cache, MEDIA_CACHE_FOLDER_NAME);
    if (dir.exists) {
      const entries = dir.list();
      for (const entry of entries) {
        try {
          if (entry.exists) {
            entry.delete();
          }
        } catch {
          // Ignore individual entry deletion errors
        }
      }
    }
  } catch {
    // Non-fatal cleanup error
  }
  return before;
}

function safeDeleteFile(file: { exists: boolean; delete: () => void }): void {
  try {
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function downloadDriveFileToCache(
  params: DownloadDriveFileParams,
): Promise<DriveResult<DownloadedDriveFile>> {
  const {
    driveFileId,
    fileName,
    forceRefresh = false,
    getAccessToken,
    onUnauthorized,
  } = params;

  if (!forceRefresh) {
    const cached = getCachedMediaFileInfo(driveFileId, fileName);
    if (cached) {
      return {
        ok: true,
        data: {
          uri: cached.uri,
          sizeBytes: cached.sizeBytes,
          fromCache: true,
        },
      };
    }
  }

  const accessToken = await getAccessToken();
  if (!accessToken) {
    const message = "Không tìm thấy phiên đăng nhập Google hợp lệ để tải tệp.";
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

  const targetFile = buildCachedMediaFile(driveFileId, fileName);
  const url = getDriveMediaUrl(driveFileId);

  try {
    const downloaded = await File.downloadFileAsync(url, targetFile, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      idempotent: true,
    });

    const info = downloaded.info();
    const sizeBytes = typeof info.size === "number" ? info.size : 0;

    if (!downloaded.exists || sizeBytes <= 0) {
      safeDeleteFile(downloaded);
      return {
        ok: false,
        error: {
          kind: "unknown",
          message: "Tệp tải về rỗng hoặc không đầy đủ. Vui lòng thử lại.",
        },
      };
    }

    return {
      ok: true,
      data: {
        uri: downloaded.uri,
        sizeBytes,
        fromCache: false,
      },
    };
  } catch (error) {
    safeDeleteFile(targetFile);

    if (isAbortError(error)) {
      return {
        ok: false,
        error: {
          kind: "network_error",
          message: "Đã hủy tải tệp.",
        },
      };
    }

    const rawMessage = getErrorMessage(error, "Không thể tải tệp từ Google Drive.");
    const lower = rawMessage.toLowerCase();

    if (lower.includes("401") || lower.includes("unauthorized")) {
      const message = 'Phiên đăng nhập Google đã hết hạn. Vui lòng bấm "Đăng nhập lại".';
      onUnauthorized?.(message);
      return {
        ok: false,
        error: {
          kind: "unauthorized",
          statusCode: 401,
          message,
          detail: rawMessage,
        },
      };
    }

    if (lower.includes("403") || lower.includes("forbidden")) {
      return {
        ok: false,
        error: {
          kind: "forbidden",
          statusCode: 403,
          message: "Bạn không có quyền tải tệp này trên Google Drive.",
          detail: rawMessage,
        },
      };
    }

    if (lower.includes("404") || lower.includes("not found")) {
      return {
        ok: false,
        error: {
          kind: "not_found",
          statusCode: 404,
          message: "Không tìm thấy tệp trên Google Drive (có thể đã bị xóa).",
          detail: rawMessage,
        },
      };
    }

    return {
      ok: false,
      error: {
        kind: "network_error",
        message: "Không thể tải tệp. Vui lòng kiểm tra kết nối mạng và thử lại.",
        detail: rawMessage,
      },
    };
  }
}
