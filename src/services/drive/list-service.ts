import { driveJsonRequest } from "./client";
import { DRIVE_FOLDER_MIME_TYPE, DriveFileListResponseSchema } from "./schemas";
import type { DriveFileListResponse, DriveResult } from "./types";

export const DEFAULT_DRIVE_PAGE_SIZE = 20;

const DRIVE_LIST_FIELDS =
  "nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,md5Checksum,thumbnailLink,trashed,parents,owners(displayName,emailAddress,me),capabilities(canAddChildren,canListChildren,canDownload,canEdit))";

export interface ListDriveFilesParams {
  folderIds: readonly string[];
  pageToken?: string;
  pageSize?: number;
  signal?: AbortSignal;
  getAccessToken: () => Promise<string | null>;
  onUnauthorized?: (reason: string) => void;
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export async function listDriveFilesInFolders(
  params: ListDriveFilesParams,
): Promise<DriveResult<DriveFileListResponse>> {
  const {
    folderIds,
    pageToken,
    pageSize = DEFAULT_DRIVE_PAGE_SIZE,
    signal,
    getAccessToken,
    onUnauthorized,
  } = params;

  const normalizedFolderIds = folderIds
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  if (normalizedFolderIds.length === 0) {
    return {
      ok: true,
      data: {
        files: [],
      },
    };
  }

  const parentClauses = normalizedFolderIds
    .map((id) => `'${escapeDriveQueryValue(id)}' in parents`)
    .join(" or ");

  const query = `(${parentClauses}) and mimeType != '${DRIVE_FOLDER_MIME_TYPE}' and trashed = false`;

  return driveJsonRequest(
    {
      path: "/files",
      query: {
        q: query,
        fields: DRIVE_LIST_FIELDS,
        orderBy: "createdTime desc",
        pageSize,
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
}
