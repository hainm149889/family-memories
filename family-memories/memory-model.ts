/**
 * Family Memories — model dữ liệu dùng chung.
 * Đi kèm spec-drive-api-model.md (2026-12-31).
 * TypeScript strict, không dùng any. UI chỉ chạm các type này,
 * không bao giờ chạm JSON thô của Google Drive.
 */

export type MemoryKind = "image" | "video" | "audio";

export interface MemoryUploader {
  displayName: string;
  emailAddress: string | null;
  photoLink: string | null;
}

export interface MemoryItem {
  driveFileId: string;
  kind: MemoryKind;
  name: string;
  caption: string | null;
  mimeType: string;
  sizeBytes: number;
  /** ISO 8601 — thời điểm đăng lên Drive, dùng để sắp xếp feed. */
  createdTime: string;
  modifiedTime: string;
  /** Thời điểm chụp từ EXIF nếu có, chỉ để hiển thị phụ. */
  takenTime: string | null;
  width: number | null;
  height: number | null;
  durationMs: number | null;
  /** Link ngắn hạn (cỡ vài giờ), không lưu bền. */
  thumbnailLink: string | null;
  md5Checksum: string | null;
  uploader: MemoryUploader | null;
  /** properties.fmClientId — UUID app sinh trước khi upload. */
  clientId: string | null;
  trashed: boolean;
  canDownload: boolean;
  canTrash: boolean;
}

/** JSON thô từ Drive API — mọi trường optional, chuẩn hóa tại biên. */
export interface DriveFileResource {
  id?: string;
  name?: string;
  mimeType?: string;
  size?: string;
  createdTime?: string;
  modifiedTime?: string;
  description?: string;
  parents?: string[];
  thumbnailLink?: string;
  hasThumbnail?: boolean;
  md5Checksum?: string;
  trashed?: boolean;
  owners?: DriveUserResource[];
  lastModifyingUser?: DriveUserResource;
  properties?: Record<string, string>;
  imageMediaMetadata?: {
    width?: number;
    height?: number;
    time?: string;
  };
  videoMediaMetadata?: {
    width?: number;
    height?: number;
    durationMillis?: string;
  };
  capabilities?: {
    canDownload?: boolean;
    canTrash?: boolean;
    canDelete?: boolean;
    canEdit?: boolean;
    canAddChildren?: boolean;
  };
}

export interface DriveUserResource {
  displayName?: string;
  emailAddress?: string;
  photoLink?: string;
}

export interface DriveFolderConfig {
  rootFolderId: string;
  rootFolderName: string;
  imagesFolderId: string;
  videosFolderId: string;
  audioFolderId: string;
}

export type UploadStatus =
  | "queued"
  | "uploading"
  | "synced"
  | "error"
  | "duplicate";

export type DriveErrorCode =
  | "unauthorized"
  | "forbidden"
  | "rateLimited"
  | "notFound"
  | "quotaExceeded"
  | "network"
  | "server"
  | "unknown";

export interface UploadTask {
  clientId: string;
  localUri: string;
  kind: MemoryKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  caption: string | null;
  targetFolderId: string;
  status: UploadStatus;
  /** 0..1 */
  progress: number;
  /** Resumable session URI — coi như secret, hết hạn sau 1 tuần. */
  sessionUri: string | null;
  uploadedBytes: number;
  driveFileId: string | null;
  errorCode: DriveErrorCode | null;
  retryCount: number;
  createdAt: string;
}

export interface CacheEntry {
  driveFileId: string;
  localPath: string;
  sizeBytes: number;
  md5Checksum: string | null;
  cachedAt: string;
  lastOpenedAt: string;
}

const isMemoryKind = (value: string | undefined): value is MemoryKind =>
  value === "image" || value === "video" || value === "audio";

/**
 * Phân loại kỷ niệm. Thứ tự: properties.fmKind -> thư mục cha -> mimeType.
 * Nhờ vậy .mp4 trong audio/ là nhạc, .mp4 trong videos/ là video.
 */
export const resolveMemoryKind = (
  raw: DriveFileResource,
  folders: DriveFolderConfig,
): MemoryKind | null => {
  const declared = raw.properties?.fmKind;
  if (isMemoryKind(declared)) return declared;

  const parent = raw.parents?.[0];
  if (parent === folders.audioFolderId) return "audio";
  if (parent === folders.videosFolderId) return "video";
  if (parent === folders.imagesFolderId) return "image";

  const mime = raw.mimeType ?? "";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return null;
};

const toUploader = (
  raw: DriveFileResource,
): MemoryUploader | null => {
  const user = raw.owners?.[0] ?? raw.lastModifyingUser;
  if (!user?.displayName) return null;
  return {
    displayName: user.displayName,
    emailAddress: user.emailAddress ?? null,
    photoLink: user.photoLink ?? null,
  };
};

/** Chuẩn hóa 1 file Drive thành MemoryItem; null nếu không phải kỷ niệm. */
export const toMemoryItem = (
  raw: DriveFileResource,
  folders: DriveFolderConfig,
): MemoryItem | null => {
  if (!raw.id || !raw.name || !raw.mimeType) return null;
  const kind = resolveMemoryKind(raw, folders);
  if (!kind) return null;

  const durationMillis = raw.videoMediaMetadata?.durationMillis;
  return {
    driveFileId: raw.id,
    kind,
    name: raw.name,
    caption: raw.description?.trim() ? raw.description : null,
    mimeType: raw.mimeType,
    sizeBytes: raw.size ? Number(raw.size) : 0,
    createdTime: raw.createdTime ?? new Date(0).toISOString(),
    modifiedTime: raw.modifiedTime ?? raw.createdTime ?? new Date(0).toISOString(),
    takenTime: raw.imageMediaMetadata?.time ?? null,
    width: raw.imageMediaMetadata?.width ?? raw.videoMediaMetadata?.width ?? null,
    height:
      raw.imageMediaMetadata?.height ?? raw.videoMediaMetadata?.height ?? null,
    durationMs: durationMillis ? Number(durationMillis) : null,
    thumbnailLink: raw.thumbnailLink ?? null,
    md5Checksum: raw.md5Checksum ?? null,
    uploader: toUploader(raw),
    clientId: raw.properties?.fmClientId ?? null,
    trashed: raw.trashed ?? false,
    canDownload: raw.capabilities?.canDownload ?? true,
    canTrash: raw.capabilities?.canTrash ?? false,
  };
};
