import {
  clearDriveMediaCache,
  getDriveMediaCacheStats,
  type MediaCacheStats,
} from "@services/drive";
import { getErrorMessage } from "@utils/error";
import * as Sharing from "expo-sharing";
import { clearVideoCacheAsync } from "expo-video";

import { usePlayerStore } from "./store";

export type SaveToDeviceResult =
  | { ok: true }
  | { ok: false; message: string };

export function getMediaCacheSummary(): MediaCacheStats {
  return getDriveMediaCacheStats();
}

export async function clearAllMediaCaches(): Promise<MediaCacheStats> {
  // Always stop active audio/video playback before deleting cached media files
  usePlayerStore.getState().stopActivePlayback();

  const stats = await clearDriveMediaCache();

  try {
    await clearVideoCacheAsync();
  } catch {
    // Non-fatal: expo-video cache clear may be unsupported on some environments
  }

  return stats;
}

export async function saveMediaFileToDevice(
  localUri: string,
  mimeType: string,
  fileName: string,
): Promise<SaveToDeviceResult> {
  try {
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      return {
        ok: false,
        message: "Thiết bị hiện tại không hỗ trợ lưu/chia sẻ tệp trực tiếp.",
      };
    }

    await Sharing.shareAsync(localUri, {
      mimeType,
      dialogTitle: `Lưu ${fileName}`,
    });

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: getErrorMessage(error, "Không thể mở hộp thoại lưu tệp về máy."),
    };
  }
}

export function formatDurationSeconds(rawSeconds: number): string {
  if (!Number.isFinite(rawSeconds) || rawSeconds <= 0) {
    return "00:00";
  }

  const totalSeconds = Math.floor(rawSeconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }

  return `${mm}:${ss}`;
}
