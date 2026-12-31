import { MEMORIES_QUERY_KEYS } from "@features/memories/hooks/use-memories-feed";
import {
  findDuplicateDriveFile,
  uploadFileToDrive,
  type RootFolderConfig,
} from "@services/drive";
import { useQueryClient } from "@tanstack/react-query";
import { getErrorMessage } from "@utils/error";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  extractFileNameFromUri,
  getSubfolderIdForKind,
  readLocalFileMetadata,
  validateUploadCandidate,
} from "../file-utils";
import { useUploadStore } from "../store";
import type { UploadCandidate, UploadItem } from "../types";

interface UseUploadQueueParams {
  config: RootFolderConfig | null;
  enabled: boolean;
  getAccessToken: () => Promise<string | null>;
  onUnauthorized: (reason: string) => void;
}

const DOCUMENT_MIME_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/wav",
  "video/mp4",
];

function createUploadId(): string {
  return `upload_${Date.now()}_${Math.random().toString(16).slice(2, 10)}`;
}

export const useUploadQueue = ({
  config,
  enabled,
  getAccessToken,
  onUnauthorized,
}: UseUploadQueueParams) => {
  const queryClient = useQueryClient();
  const items = useUploadStore((state) => state.items);
  const enqueue = useUploadStore((state) => state.enqueue);
  const updateItem = useUploadStore((state) => state.updateItem);
  const removeItem = useUploadStore((state) => state.removeItem);
  const clearFinished = useUploadStore((state) => state.clearFinished);

  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const isProcessingRef = useRef(false);

  const processItem = useCallback(
    async (item: UploadItem) => {
      updateItem(item.id, {
        status: "checking_duplicate",
        errorMessage: null,
        duplicateReason: null,
        duplicateFileName: null,
      });

      const localMeta = item.md5Checksum
        ? { sizeBytes: item.sizeBytes, md5Checksum: item.md5Checksum, mimeType: item.mimeType }
        : readLocalFileMetadata(item.localUri, item.mimeType, item.sizeBytes);

      const resolvedSize = localMeta.sizeBytes > 0 ? localMeta.sizeBytes : item.sizeBytes;
      const resolvedMd5 = localMeta.md5Checksum;

      updateItem(item.id, {
        sizeBytes: resolvedSize,
        md5Checksum: resolvedMd5,
      });

      // Only skip duplicate check when resuming an existing resumable upload session
      if (!item.resumableSessionUri) {
        const dupResult = await findDuplicateDriveFile({
          folderId: item.targetFolderId,
          name: item.name,
          sizeBytes: resolvedSize,
          md5Checksum: resolvedMd5,
          getAccessToken,
          onUnauthorized,
        });

        if (!dupResult.ok) {
          updateItem(item.id, {
            status: "error",
            errorMessage: dupResult.error.message,
          });
          return;
        }

        if (dupResult.data.isDuplicate) {
          updateItem(item.id, {
            status: "duplicate",
            progress: 1,
            duplicateReason: dupResult.data.matchReason,
            duplicateFileName: dupResult.data.existingFile.name,
            driveFileId: dupResult.data.existingFile.id,
          });
          return;
        }
      }

      updateItem(item.id, { status: "uploading", errorMessage: null });

      const uploadResult = await uploadFileToDrive({
        folderId: item.targetFolderId,
        localUri: item.localUri,
        name: item.name,
        mimeType: item.mimeType,
        sizeBytes: resolvedSize,
        existingSessionUri: item.resumableSessionUri,
        getAccessToken,
        onUnauthorized,
        onSessionUri: (sessionUri) => {
          updateItem(item.id, { resumableSessionUri: sessionUri });
        },
        onProgress: ({ bytesUploaded, progress }) => {
          updateItem(item.id, {
            bytesUploaded,
            progress,
          });
        },
      });

      if (!uploadResult.ok) {
        updateItem(item.id, {
          status: "error",
          errorMessage: uploadResult.error.message,
        });
        return;
      }

      updateItem(item.id, {
        status: "completed",
        progress: 1,
        bytesUploaded: resolvedSize,
        driveFileId: uploadResult.data.id,
        resumableSessionUri: null,
        errorMessage: null,
      });

      await queryClient.invalidateQueries({ queryKey: MEMORIES_QUERY_KEYS.all });
    },
    [getAccessToken, onUnauthorized, queryClient, updateItem],
  );

  const runQueue = useCallback(async () => {
    if (isProcessingRef.current || !enabled) {
      return;
    }

    isProcessingRef.current = true;
    try {
      while (true) {
        const nextItem = useUploadStore
          .getState()
          .items.find((entry) => entry.status === "queued");
        if (!nextItem) {
          break;
        }
        await processItem(nextItem);
      }
    } finally {
      isProcessingRef.current = false;
    }
  }, [enabled, processItem]);

  useEffect(() => {
    const hasQueued = items.some((entry) => entry.status === "queued");
    if (hasQueued && enabled && !isProcessingRef.current) {
      void runQueue();
    }
  }, [items, enabled, runQueue]);

  const enqueueCandidates = useCallback(
    (candidates: readonly UploadCandidate[]) => {
      if (!config || !enabled) {
        setNoticeMessage("Hãy đăng nhập Google OAuth và kết nối thư mục Drive trước khi tải tệp lên.");
        return;
      }

      const validItems: UploadItem[] = [];
      const errors: string[] = [];

      for (const candidate of candidates) {
        const localMeta = readLocalFileMetadata(
          candidate.localUri,
          candidate.mimeType,
          candidate.sizeBytes,
        );
        const validation = validateUploadCandidate(
          { ...candidate, mimeType: localMeta.mimeType || candidate.mimeType },
          localMeta.sizeBytes,
        );

        if (!validation.ok) {
          errors.push(validation.reason);
          continue;
        }

        validItems.push({
          id: createUploadId(),
          localUri: candidate.localUri,
          name: candidate.name,
          mimeType: validation.mimeType,
          kind: validation.kind,
          sizeBytes: validation.sizeBytes,
          md5Checksum: localMeta.md5Checksum,
          status: "queued",
          progress: 0,
          bytesUploaded: 0,
          targetFolderId: getSubfolderIdForKind(config, validation.kind),
          resumableSessionUri: null,
          errorMessage: null,
          duplicateReason: null,
          duplicateFileName: null,
          driveFileId: null,
          createdAt: new Date().toISOString(),
        });
      }

      if (errors.length > 0) {
        setNoticeMessage(errors[0] ?? "Một số tệp không hợp lệ.");
      } else {
        setNoticeMessage(null);
      }

      if (validItems.length > 0) {
        enqueue(validItems);
      }
    },
    [config, enabled, enqueue],
  );

  const pickFromGallery = useCallback(async () => {
    if (!config || !enabled) {
      setNoticeMessage("Cần đăng nhập Google OAuth và cấu hình thư mục Drive trước khi tải lên.");
      return;
    }

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setNoticeMessage("Cần cấp quyền truy cập Thư viện ảnh để chọn ảnh hoặc video.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (result.canceled || result.assets.length === 0) {
        return;
      }

      const candidates: UploadCandidate[] = result.assets.map((asset) => {
        const isVideo = asset.type === "video";
        const fallbackMime = isVideo ? "video/mp4" : "image/jpeg";
        const name =
          asset.fileName && asset.fileName.trim().length > 0
            ? asset.fileName.trim()
            : extractFileNameFromUri(asset.uri, isVideo ? "video" : "image");

        return {
          localUri: asset.uri,
          name,
          mimeType: asset.mimeType ?? fallbackMime,
          sizeBytes: asset.fileSize,
        };
      });

      enqueueCandidates(candidates);
    } catch (error: unknown) {
      setNoticeMessage(getErrorMessage(error, "Không thể mở thư viện ảnh/video."));
    }
  }, [config, enabled, enqueueCandidates]);

  const pickMediaDocuments = useCallback(async () => {
    if (!config || !enabled) {
      setNoticeMessage("Cần đăng nhập Google OAuth và cấu hình thư mục Drive trước khi tải lên.");
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: DOCUMENT_MIME_TYPES,
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled || result.assets.length === 0) {
        return;
      }

      const candidates: UploadCandidate[] = result.assets.map((asset) => ({
        localUri: asset.uri,
        name: asset.name || extractFileNameFromUri(asset.uri, "media"),
        mimeType: asset.mimeType ?? "application/octet-stream",
        sizeBytes: asset.size,
      }));

      enqueueCandidates(candidates);
    } catch (error: unknown) {
      setNoticeMessage(getErrorMessage(error, "Không thể mở trình chọn tệp .mp3/.mp4."));
    }
  }, [config, enabled, enqueueCandidates]);

  const retryItem = useCallback(
    (id: string) => {
      updateItem(id, {
        status: "queued",
        errorMessage: null,
      });
    },
    [updateItem],
  );

  const dismissNotice = useCallback(() => {
    setNoticeMessage(null);
  }, []);

  const summary = useMemo(() => {
    let activeCount = 0;
    let errorCount = 0;
    let finishedCount = 0;

    for (const item of items) {
      if (
        item.status === "queued" ||
        item.status === "checking_duplicate" ||
        item.status === "uploading"
      ) {
        activeCount += 1;
      } else if (item.status === "error") {
        errorCount += 1;
        finishedCount += 1;
      } else {
        finishedCount += 1;
      }
    }

    return { activeCount, errorCount, finishedCount, totalCount: items.length };
  }, [items]);

  return {
    items,
    summary,
    noticeMessage,
    dismissNotice,
    pickFromGallery,
    pickMediaDocuments,
    retryItem,
    removeItem,
    clearFinished,
  };
};
