import type { z } from "zod";

import type {
  AudioMemorySchema,
  ImageMemorySchema,
  MemoryFilterSchema,
  MemoryItemSchema,
  MemoryKindSchema,
  SyncStatusSchema,
  VideoMemorySchema,
} from "./schemas";

export type MemoryKind = z.infer<typeof MemoryKindSchema>;
export type SyncStatus = z.infer<typeof SyncStatusSchema>;
export type MemoryFilter = z.infer<typeof MemoryFilterSchema>;

export type ImageMemory = z.infer<typeof ImageMemorySchema>;
export type VideoMemory = z.infer<typeof VideoMemorySchema>;
export type AudioMemory = z.infer<typeof AudioMemorySchema>;
export type MemoryItem = z.infer<typeof MemoryItemSchema>;

export function isImageMemory(item: MemoryItem): item is ImageMemory {
  return item.kind === "image";
}

export function isVideoMemory(item: MemoryItem): item is VideoMemory {
  return item.kind === "video";
}

export function isAudioMemory(item: MemoryItem): item is AudioMemory {
  return item.kind === "audio";
}

export const ALLOWED_MIME_TYPES: Record<MemoryKind, readonly string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/gif"],
  video: ["video/mp4", "video/quicktime", "video/x-m4v", "video/webm"],
  audio: ["audio/mpeg", "audio/mp3", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav"],
};

export const MAX_FILE_SIZE_BYTES: Record<MemoryKind, number> = {
  image: 50 * 1024 * 1024, // 50 MB
  video: 500 * 1024 * 1024, // 500 MB
  audio: 100 * 1024 * 1024, // 100 MB
};

export function inferMemoryKindFromMimeAndName(
  mimeType: string,
  fileName: string,
): MemoryKind | null {
  const normalizedMime = mimeType.toLowerCase();
  const normalizedName = fileName.toLowerCase();

  if (normalizedMime.startsWith("image/")) {
    return "image";
  }

  if (normalizedName.endsWith(".mp3") || normalizedName.endsWith(".m4a") || normalizedName.endsWith(".aac") || normalizedName.endsWith(".wav")) {
    return "audio";
  }

  if (normalizedMime.startsWith("audio/")) {
    return "audio";
  }

  if (normalizedMime.startsWith("video/") || normalizedName.endsWith(".mov") || normalizedName.endsWith(".mp4")) {
    return "video";
  }

  return null;
}
