import type { z } from "zod";

import type {
  DriveFileListResponseSchema,
  DriveFileSchema,
  RootFolderConfigSchema,
  SubfolderMapSchema,
} from "./schemas";

export type DriveFile = z.infer<typeof DriveFileSchema>;
export type DriveFileListResponse = z.infer<typeof DriveFileListResponseSchema>;
export type SubfolderMap = z.infer<typeof SubfolderMapSchema>;
export type RootFolderConfig = z.infer<typeof RootFolderConfigSchema>;

export type SubfolderName = keyof SubfolderMap;

export type DriveApiErrorKind =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "rate_limited"
  | "server_error"
  | "network_error"
  | "validation_error"
  | "invalid_folder"
  | "unknown";

export interface DriveApiError {
  kind: DriveApiErrorKind;
  statusCode?: number;
  message: string;
  detail?: string;
}

export type DriveResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: DriveApiError };

export interface SubfolderCheckItem {
  name: SubfolderName;
  folderId: string;
  status: "found" | "created";
}

export interface RootFolderVerification {
  config: RootFolderConfig;
  canWrite: boolean;
  subfolderChecks: readonly SubfolderCheckItem[];
}
