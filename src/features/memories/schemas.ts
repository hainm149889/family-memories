import { z } from "zod";

export const MemoryKindSchema = z.enum(["image", "video", "audio"]);

export const SyncStatusSchema = z.enum(["synced", "uploading", "pending", "error"]);

const BaseMemoryFieldsSchema = z.object({
  driveFileId: z.string().min(1),
  name: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().nonnegative(),
  createdTime: z.string().min(1),
  md5Checksum: z.string().nullable(),
  uploadedBy: z.string().min(1),
  thumbnailLink: z.string().nullable(),
  cachedLocalUri: z.string().nullable(),
  syncStatus: SyncStatusSchema,
});

export const ImageMemorySchema = BaseMemoryFieldsSchema.extend({
  kind: z.literal("image"),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
});

export const VideoMemorySchema = BaseMemoryFieldsSchema.extend({
  kind: z.literal("video"),
  durationMillis: z.number().nonnegative().nullable().optional(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
});

export const AudioMemorySchema = BaseMemoryFieldsSchema.extend({
  kind: z.literal("audio"),
  durationMillis: z.number().nonnegative().nullable().optional(),
});

export const MemoryItemSchema = z.discriminatedUnion("kind", [
  ImageMemorySchema,
  VideoMemorySchema,
  AudioMemorySchema,
]);

export const MemoryFilterSchema = z.enum(["all", "image", "video", "audio"]);
