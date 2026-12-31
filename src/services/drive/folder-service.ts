import { driveJsonRequest } from "./client";
import { SUBFOLDER_NAMES } from "./config";
import {
  DRIVE_FOLDER_MIME_TYPE,
  DriveFileListResponseSchema,
  DriveFileSchema,
} from "./schemas";
import type {
  DriveResult,
  RootFolderVerification,
  SubfolderCheckItem,
  SubfolderMap,
  SubfolderName,
} from "./types";

interface FolderServiceAuth {
  getAccessToken: () => Promise<string | null>;
  onUnauthorized?: (reason: string) => void;
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

async function findSubfolder(
  rootFolderId: string,
  name: SubfolderName,
  auth: FolderServiceAuth,
): Promise<DriveResult<string | null>> {
  const escapedParent = escapeDriveQueryValue(rootFolderId);
  const escapedName = escapeDriveQueryValue(name);
  const query = `'${escapedParent}' in parents and name = '${escapedName}' and mimeType = '${DRIVE_FOLDER_MIME_TYPE}' and trashed = false`;

  const result = await driveJsonRequest(
    {
      path: "/files",
      query: {
        q: query,
        fields: "files(id,name,mimeType)",
        pageSize: 1,
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
      },
      getAccessToken: auth.getAccessToken,
      onUnauthorized: auth.onUnauthorized,
    },
    DriveFileListResponseSchema,
  );

  if (!result.ok) {
    return result;
  }

  const folder = result.data.files[0];
  return { ok: true, data: folder ? folder.id : null };
}

async function createSubfolder(
  rootFolderId: string,
  name: SubfolderName,
  auth: FolderServiceAuth,
): Promise<DriveResult<string>> {
  const result = await driveJsonRequest(
    {
      method: "POST",
      path: "/files",
      query: {
        fields: "id,name,mimeType",
        supportsAllDrives: true,
      },
      body: {
        name,
        mimeType: DRIVE_FOLDER_MIME_TYPE,
        parents: [rootFolderId],
      },
      getAccessToken: auth.getAccessToken,
      onUnauthorized: auth.onUnauthorized,
    },
    DriveFileSchema,
  );

  if (!result.ok) {
    return result;
  }

  return { ok: true, data: result.data.id };
}

export async function verifyRootFolderAndEnsureSubfolders(
  rootFolderId: string,
  auth: FolderServiceAuth,
): Promise<DriveResult<RootFolderVerification>> {
  const metadataResult = await driveJsonRequest(
    {
      path: `/files/${encodeURIComponent(rootFolderId)}`,
      query: {
        fields: "id,name,mimeType,trashed,capabilities(canAddChildren,canListChildren,canEdit)",
        supportsAllDrives: true,
      },
      getAccessToken: auth.getAccessToken,
      onUnauthorized: auth.onUnauthorized,
    },
    DriveFileSchema,
  );

  if (!metadataResult.ok) {
    return metadataResult;
  }

  const rootFolder = metadataResult.data;

  if (rootFolder.trashed) {
    return {
      ok: false,
      error: {
        kind: "invalid_folder",
        message:
          "Thư mục gốc đang nằm trong Thùng rác của Google Drive. Vui lòng khôi phục hoặc chọn thư mục khác.",
      },
    };
  }

  if (rootFolder.mimeType !== DRIVE_FOLDER_MIME_TYPE) {
    return {
      ok: false,
      error: {
        kind: "invalid_folder",
        message: "ID bạn nhập là một tệp tin, không phải thư mục Google Drive.",
      },
    };
  }

  const canWrite = Boolean(rootFolder.capabilities?.canAddChildren ?? rootFolder.capabilities?.canEdit);
  const subfolderIds: Partial<SubfolderMap> = {};
  const subfolderChecks: SubfolderCheckItem[] = [];

  for (const name of SUBFOLDER_NAMES) {
    const existingResult = await findSubfolder(rootFolder.id, name, auth);
    if (!existingResult.ok) {
      return existingResult;
    }

    if (existingResult.data) {
      subfolderIds[name] = existingResult.data;
      subfolderChecks.push({ name, folderId: existingResult.data, status: "found" });
      continue;
    }

    if (!canWrite) {
      return {
        ok: false,
        error: {
          kind: "forbidden",
          statusCode: 403,
          message: `Thư mục con "${name}/" chưa tồn tại và tài khoản của bạn chưa có quyền Editor để tạo mới. Vui lòng liên hệ chủ nhóm cấp quyền Editor.`,
        },
      };
    }

    const createdResult = await createSubfolder(rootFolder.id, name, auth);
    if (!createdResult.ok) {
      return createdResult;
    }

    subfolderIds[name] = createdResult.data;
    subfolderChecks.push({ name, folderId: createdResult.data, status: "created" });
  }

  if (!subfolderIds.images || !subfolderIds.videos || !subfolderIds.audio) {
    return {
      ok: false,
      error: {
        kind: "unknown",
        message: "Không thể xác nhận đầy đủ 3 thư mục con (images, videos, audio).",
      },
    };
  }

  return {
    ok: true,
    data: {
      config: {
        rootFolderId: rootFolder.id,
        rootFolderName: rootFolder.name,
        subfolders: {
          images: subfolderIds.images,
          videos: subfolderIds.videos,
          audio: subfolderIds.audio,
        },
        verifiedAt: new Date().toISOString(),
      },
      canWrite,
      subfolderChecks,
    },
  };
}
