import type { DriveFile, RootFolderConfig } from "@services/drive";

import { MemoryItemSchema } from "./schemas";
import { inferMemoryKindFromMimeAndName, type MemoryFilter, type MemoryItem } from "./types";

function parseSizeBytes(rawSize: string | undefined): number {
  if (!rawSize) {
    return 0;
  }

  const parsed = Number.parseInt(rawSize, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }

  return parsed;
}

function resolveUploaderName(file: DriveFile): string {
  const firstOwner = file.owners?.[0];
  if (firstOwner?.displayName && firstOwner.displayName.trim().length > 0) {
    return firstOwner.displayName.trim();
  }
  if (firstOwner?.emailAddress && firstOwner.emailAddress.trim().length > 0) {
    return firstOwner.emailAddress.trim();
  }
  return "Thành viên gia đình";
}

export function mapDriveFileToMemoryItem(file: DriveFile): MemoryItem | null {
  if (file.trashed) {
    return null;
  }

  const kind = inferMemoryKindFromMimeAndName(file.mimeType, file.name);
  if (!kind) {
    return null;
  }

  const createdTime = file.createdTime ?? file.modifiedTime ?? new Date().toISOString();

  const candidate = {
    driveFileId: file.id,
    name: file.name,
    mimeType: file.mimeType,
    sizeBytes: parseSizeBytes(file.size),
    createdTime,
    md5Checksum: file.md5Checksum ?? null,
    uploadedBy: resolveUploaderName(file),
    thumbnailLink: file.thumbnailLink ?? null,
    cachedLocalUri: null,
    syncStatus: "synced" as const,
    kind,
  };

  const parsed = MemoryItemSchema.safeParse(candidate);
  if (!parsed.success) {
    return null;
  }

  return parsed.data;
}

export interface MappedDrivePage {
  items: MemoryItem[];
  skippedCount: number;
}

export function mapDriveFilesToMemories(files: readonly DriveFile[]): MappedDrivePage {
  const items: MemoryItem[] = [];
  let skippedCount = 0;

  for (const file of files) {
    const mapped = mapDriveFileToMemoryItem(file);
    if (mapped) {
      items.push(mapped);
    } else {
      skippedCount += 1;
    }
  }

  return { items, skippedCount };
}

export function getTargetFolderIdsForFilter(
  config: RootFolderConfig,
  filter: MemoryFilter,
): readonly string[] {
  switch (filter) {
    case "image":
      return [config.subfolders.images];
    case "video":
      return [config.subfolders.videos];
    case "audio":
      return [config.subfolders.audio];
    case "all":
      return [config.subfolders.images, config.subfolders.videos, config.subfolders.audio];
  }
}

export function matchesMemoryFilter(item: MemoryItem, filter: MemoryFilter): boolean {
  if (filter === "all") {
    return true;
  }
  return item.kind === filter;
}
