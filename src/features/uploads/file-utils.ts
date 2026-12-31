import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  formatBytes,
  inferMemoryKindFromMimeAndName,
  type MemoryKind,
} from "@features/memories";
import type { RootFolderConfig } from "@services/drive";
import { File } from "expo-file-system";

import type { UploadCandidate } from "./types";

export interface LocalFileMetadata {
  sizeBytes: number;
  md5Checksum: string | null;
  mimeType: string;
}

export function extractFileNameFromUri(uri: string, fallbackPrefix: string): string {
  const cleaned = uri.split("?")[0] ?? uri;
  const lastSegment = cleaned.split("/").pop();
  if (lastSegment && lastSegment.trim().length > 0) {
    try {
      return decodeURIComponent(lastSegment.trim());
    } catch {
      return lastSegment.trim();
    }
  }
  return `${fallbackPrefix}_${Date.now()}`;
}

export function readLocalFileMetadata(
  uri: string,
  fallbackMimeType: string,
  fallbackSizeBytes?: number,
): LocalFileMetadata {
  try {
    const file = new File(uri);
    const info = file.info({ md5: true });
    const sizeBytes =
      typeof info.size === "number" && info.size >= 0
        ? info.size
        : typeof fallbackSizeBytes === "number" && fallbackSizeBytes >= 0
          ? fallbackSizeBytes
          : 0;
    const md5Checksum =
      typeof info.md5 === "string" && info.md5.trim().length > 0
        ? info.md5.trim().toLowerCase()
        : null;
    const mimeType =
      file.type && file.type.trim().length > 0
        ? file.type.trim()
        : fallbackMimeType;

    return { sizeBytes, md5Checksum, mimeType };
  } catch {
    return {
      sizeBytes: typeof fallbackSizeBytes === "number" && fallbackSizeBytes >= 0 ? fallbackSizeBytes : 0,
      md5Checksum: null,
      mimeType: fallbackMimeType,
    };
  }
}

export function inferDefaultMimeType(kind: MemoryKind, fileName: string): string {
  const lower = fileName.toLowerCase();
  if (kind === "image") {
    if (lower.endsWith(".png")) return "image/png";
    if (lower.endsWith(".webp")) return "image/webp";
    if (lower.endsWith(".heic")) return "image/heic";
    if (lower.endsWith(".heif")) return "image/heif";
    if (lower.endsWith(".gif")) return "image/gif";
    return "image/jpeg";
  }
  if (kind === "audio") {
    if (lower.endsWith(".mp3")) return "audio/mpeg";
    if (lower.endsWith(".m4a")) return "audio/mp4";
    if (lower.endsWith(".aac")) return "audio/aac";
    if (lower.endsWith(".wav")) return "audio/wav";
    return "audio/mpeg";
  }
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (lower.endsWith(".webm")) return "video/webm";
  return "video/mp4";
}

export function getSubfolderIdForKind(config: RootFolderConfig, kind: MemoryKind): string {
  switch (kind) {
    case "image":
      return config.subfolders.images;
    case "video":
      return config.subfolders.videos;
    case "audio":
      return config.subfolders.audio;
  }
}

export type ValidationResult =
  | {
      ok: true;
      kind: MemoryKind;
      mimeType: string;
      sizeBytes: number;
    }
  | {
      ok: false;
      reason: string;
    };

export function validateUploadCandidate(
  candidate: UploadCandidate,
  sizeBytes: number,
): ValidationResult {
  const kind = inferMemoryKindFromMimeAndName(candidate.mimeType, candidate.name);
  if (!kind) {
    return {
      ok: false,
      reason: `Tệp "${candidate.name}" không thuộc định dạng ảnh, video hoặc âm thanh được hỗ trợ.`,
    };
  }

  const normalizedMime = (candidate.mimeType || inferDefaultMimeType(kind, candidate.name)).toLowerCase();
  const allowedList = ALLOWED_MIME_TYPES[kind];
  const extensionAllowed =
    (kind === "audio" && /\.(mp3|m4a|aac|wav)$/i.test(candidate.name)) ||
    (kind === "video" && /\.(mp4|mov|m4v|webm)$/i.test(candidate.name)) ||
    (kind === "image" && /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(candidate.name));

  if (!allowedList.includes(normalizedMime) && !extensionAllowed) {
    return {
      ok: false,
      reason: `Định dạng tệp "${candidate.name}" (${normalizedMime}) chưa được hỗ trợ.`,
    };
  }

  if (sizeBytes <= 0) {
    return {
      ok: false,
      reason: `Tệp "${candidate.name}" rỗng hoặc không đọc được dung lượng.`,
    };
  }

  const maxSize = MAX_FILE_SIZE_BYTES[kind];
  if (sizeBytes > maxSize) {
    return {
      ok: false,
      reason: `Tệp "${candidate.name}" (${formatBytes(sizeBytes)}) vượt quá giới hạn tối đa ${formatBytes(maxSize)}.`,
    };
  }

  return {
    ok: true,
    kind,
    mimeType: allowedList.includes(normalizedMime)
      ? normalizedMime
      : inferDefaultMimeType(kind, candidate.name),
    sizeBytes,
  };
}
