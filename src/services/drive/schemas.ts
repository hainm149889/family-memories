import { z } from "zod";

export const DRIVE_FOLDER_MIME_TYPE = "application/vnd.google-apps.folder";

export const DriveOwnerSchema = z.object({
  displayName: z.string().optional(),
  emailAddress: z.string().optional(),
  me: z.boolean().optional(),
});

export const DriveCapabilitiesSchema = z.object({
  canAddChildren: z.boolean().optional(),
  canListChildren: z.boolean().optional(),
  canDownload: z.boolean().optional(),
  canEdit: z.boolean().optional(),
});

export const DriveFileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  mimeType: z.string().min(1),
  size: z.string().optional(),
  createdTime: z.string().optional(),
  modifiedTime: z.string().optional(),
  md5Checksum: z.string().optional(),
  thumbnailLink: z.string().optional(),
  trashed: z.boolean().optional(),
  parents: z.array(z.string()).optional(),
  owners: z.array(DriveOwnerSchema).optional(),
  capabilities: DriveCapabilitiesSchema.optional(),
});

export const DriveFileListResponseSchema = z.object({
  nextPageToken: z.string().optional(),
  files: z.array(DriveFileSchema).default([]),
});

export const DriveErrorPayloadSchema = z.object({
  error: z.object({
    code: z.number().optional(),
    message: z.string().optional(),
    status: z.string().optional(),
    errors: z
      .array(
        z.object({
          reason: z.string().optional(),
          message: z.string().optional(),
        }),
      )
      .optional(),
  }),
});

export const SubfolderMapSchema = z.object({
  images: z.string().min(1),
  videos: z.string().min(1),
  audio: z.string().min(1),
});

export const RootFolderConfigSchema = z.object({
  rootFolderId: z.string().min(1),
  rootFolderName: z.string().min(1),
  subfolders: SubfolderMapSchema,
  verifiedAt: z.string().min(1),
});
