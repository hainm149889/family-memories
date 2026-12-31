import type { MemoryKind } from "@features/memories";
import type { DuplicateMatchReason } from "@services/drive";

export type UploadStatus =
  | "queued"
  | "checking_duplicate"
  | "uploading"
  | "completed"
  | "duplicate"
  | "error";

export interface UploadItem {
  id: string;
  localUri: string;
  name: string;
  mimeType: string;
  kind: MemoryKind;
  sizeBytes: number;
  md5Checksum: string | null;
  status: UploadStatus;
  progress: number;
  bytesUploaded: number;
  targetFolderId: string;
  resumableSessionUri: string | null;
  errorMessage: string | null;
  duplicateReason: DuplicateMatchReason | null;
  duplicateFileName: string | null;
  driveFileId: string | null;
  createdAt: string;
}

export interface UploadCandidate {
  localUri: string;
  name: string;
  mimeType: string;
  sizeBytes?: number;
}
