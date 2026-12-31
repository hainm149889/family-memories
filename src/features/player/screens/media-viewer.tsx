import { Button } from "@components/button";
import { StatusBanner } from "@components/status-banner";
import { useAuth } from "@features/auth";
import {
  formatBytes,
  formatMemoryDate,
  MEMORY_KIND_META,
} from "@features/memories/format";
import type { MemoryItem } from "@features/memories/types";
import type { AuthStackParamList } from "@navigation/screen-types";
import { AppScreen } from "@navigation/screen-types";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { downloadDriveFileToCache, getCachedMediaFileInfo } from "@services/drive";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { clearAllMediaCaches, saveMediaFileToDevice } from "../cache";
import { AudioMemoryPlayer } from "../components/audio-memory-player";
import { VideoMemoryPlayer } from "../components/video-memory-player";
import { ZoomableImageViewer } from "../components/zoomable-image-viewer";
import { usePlayerStore } from "../store";

type MediaViewerRouteProp = RouteProp<AuthStackParamList, AppScreen.MediaViewer>;
type MediaViewerNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  AppScreen.MediaViewer
>;

interface MediaBanner {
  tone: "info" | "success" | "warning" | "error";
  title: string;
  message: string;
}

export const MediaViewer = () => {
  const navigation = useNavigation<MediaViewerNavigationProp>();
  const route = useRoute<MediaViewerRouteProp>();
  const { getValidAccessToken, markSessionExpired } = useAuth();
  const stopActivePlayback = usePlayerStore((s) => s.stopActivePlayback);

  const items = useMemo<readonly MemoryItem[]>(() => {
    if (route.params.items && route.params.items.length > 0) {
      return route.params.items;
    }
    return [route.params.initialItem];
  }, [route.params.initialItem, route.params.items]);

  const initialIndex = useMemo(() => {
    const idx = items.findIndex(
      (entry) => entry.driveFileId === route.params.initialItem.driveFileId,
    );
    return idx >= 0 ? idx : 0;
  }, [items, route.params.initialItem.driveFileId]);

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);
  const [isLoadingMedia, setIsLoadingMedia] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<MediaBanner | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestIdRef = useRef(0);

  const activeItem = items[currentIndex] ?? route.params.initialItem;
  const meta = MEMORY_KIND_META[activeItem.kind];
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < items.length - 1;

  // Ensure any active audio/video stops when leaving this screen
  useEffect(() => {
    return () => {
      stopActivePlayback();
    };
  }, [stopActivePlayback]);

  // Download or load cached media for the active item
  useEffect(() => {
    const requestId = ++requestIdRef.current;
    setBanner(null);
    setLoadError(null);

    const cached = getCachedMediaFileInfo(activeItem.driveFileId, activeItem.name);
    if (cached && reloadNonce === 0) {
      setLocalUri(cached.uri);
      setIsFromCache(true);
      setIsLoadingMedia(false);
      return;
    }

    setLocalUri(null);
    setIsFromCache(false);
    setIsLoadingMedia(true);

    void downloadDriveFileToCache({
      driveFileId: activeItem.driveFileId,
      fileName: activeItem.name,
      expectedSizeBytes: activeItem.sizeBytes,
      forceRefresh: reloadNonce > 0,
      getAccessToken: getValidAccessToken,
      onUnauthorized: markSessionExpired,
    }).then((result) => {
      if (requestIdRef.current !== requestId) {
        return;
      }

      if (result.ok) {
        setLocalUri(result.data.uri);
        setIsFromCache(result.data.fromCache);
        setLoadError(null);
      } else {
        setLocalUri(null);
        setIsFromCache(false);
        setLoadError(result.error.message);
      }
      setIsLoadingMedia(false);
    });
  }, [
    activeItem.driveFileId,
    activeItem.name,
    activeItem.sizeBytes,
    reloadNonce,
    getValidAccessToken,
    markSessionExpired,
  ]);

  const handleClose = useCallback(() => {
    stopActivePlayback();
    navigation.goBack();
  }, [navigation, stopActivePlayback]);

  const handleGoToIndex = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= items.length) {
        return;
      }
      stopActivePlayback();
      setReloadNonce(0);
      setCurrentIndex(nextIndex);
    },
    [items.length, stopActivePlayback],
  );

  const handlePrev = useCallback(() => {
    handleGoToIndex(currentIndex - 1);
  }, [currentIndex, handleGoToIndex]);

  const handleNext = useCallback(() => {
    handleGoToIndex(currentIndex + 1);
  }, [currentIndex, handleGoToIndex]);

  const handleRetry = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  const handleDownloadToDevice = useCallback(async () => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    setBanner(null);

    try {
      let targetUri = localUri;
      if (!targetUri) {
        const result = await downloadDriveFileToCache({
          driveFileId: activeItem.driveFileId,
          fileName: activeItem.name,
          expectedSizeBytes: activeItem.sizeBytes,
          getAccessToken: getValidAccessToken,
          onUnauthorized: markSessionExpired,
        });

        if (!result.ok) {
          setBanner({
            tone: "error",
            title: "Tải về thất bại",
            message: result.error.message,
          });
          return;
        }

        targetUri = result.data.uri;
        setLocalUri(targetUri);
        setIsFromCache(result.data.fromCache);
      }

      const shareResult = await saveMediaFileToDevice(
        targetUri,
        activeItem.mimeType,
        activeItem.name,
      );

      if (!shareResult.ok) {
        setBanner({
          tone: "warning",
          title: "Không thể lưu tệp",
          message: shareResult.message,
        });
      }
    } finally {
      setIsSaving(false);
    }
  }, [
    isSaving,
    localUri,
    activeItem.driveFileId,
    activeItem.name,
    activeItem.sizeBytes,
    activeItem.mimeType,
    getValidAccessToken,
    markSessionExpired,
  ]);

  const handleClearCache = useCallback(() => {
    if (isClearingCache) {
      return;
    }

    Alert.alert(
      "Xóa bộ nhớ đệm media?",
      "Tất cả ảnh, video và nhạc đã tải tạm trên máy sẽ bị xóa. Bạn có thể tải lại từ Google Drive bất cứ lúc nào.",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa cache",
          style: "destructive",
          onPress: () => {
            setIsClearingCache(true);
            void clearAllMediaCaches()
              .then((freed) => {
                setIsFromCache(false);
                setBanner({
                  tone: "success",
                  title: "Đã xóa bộ nhớ đệm",
                  message:
                    freed.fileCount > 0
                      ? `Đã giải phóng ${formatBytes(freed.totalBytes)} (${freed.fileCount} tệp).`
                      : "Bộ nhớ đệm hiện đang trống.",
                });
              })
              .finally(() => {
                setIsClearingCache(false);
              });
          },
        },
      ],
    );
  }, [isClearingCache]);

  const renderViewerBody = () => {
    if (isLoadingMedia) {
      return (
        <View className="flex-1 items-center justify-center gap-3 px-6">
          <ActivityIndicator size="large" color="#60a5fa" />
          <Text className="text-center text-sm font-medium text-slate-200">
            Đang tải {meta.label.toLowerCase()} từ Google Drive...
          </Text>
          <Text className="text-center text-xs text-slate-400">
            {formatBytes(activeItem.sizeBytes)} • {activeItem.name}
          </Text>
        </View>
      );
    }

    if (loadError || !localUri) {
      return (
        <View className="flex-1 items-center justify-center gap-3 px-6">
          <Text className="text-center text-base font-semibold text-red-400">
            Không tải được tệp media
          </Text>
          <Text className="text-center text-xs leading-5 text-slate-300">
            {loadError ?? "Không tìm thấy dữ liệu tệp cục bộ."}
          </Text>
          <Button
            accessibilityRole="button"
            onPress={handleRetry}
            className="mt-1 h-10 rounded-xl bg-blue-600 px-5 active:bg-blue-700"
          >
            <Text className="text-xs font-semibold text-white">Thử tải lại</Text>
          </Button>
        </View>
      );
    }

    if (activeItem.kind === "image") {
      return (
        <ZoomableImageViewer
          key={activeItem.driveFileId}
          uri={localUri}
          onError={() => setLoadError("Không thể giải mã tệp ảnh này.")}
        />
      );
    }

    if (activeItem.kind === "video") {
      return (
        <VideoMemoryPlayer
          key={activeItem.driveFileId}
          driveFileId={activeItem.driveFileId}
          uri={localUri}
          onRetry={handleRetry}
        />
      );
    }

    return (
      <AudioMemoryPlayer
        key={activeItem.driveFileId}
        item={activeItem}
        uri={localUri}
        hasPrev={hasPrev}
        hasNext={hasNext}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-950" edges={["top", "bottom", "left", "right"]}>
      <StatusBar style="light" />

      {/* Top Bar */}
      <View className="flex-row items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-2.5">
        <Button
          accessibilityRole="button"
          variant="outline"
          size="sm"
          onPress={handleClose}
          className="h-9 rounded-xl border-slate-700 bg-slate-900 px-3"
        >
          <Text className="text-xs font-semibold text-slate-100">Đóng</Text>
        </Button>

        <View className="items-center">
          <Text className="text-xs font-semibold text-slate-100">
            {currentIndex + 1} / {items.length}
          </Text>
          <Text className="text-[10px] text-slate-400">
            {meta.label} • {isFromCache ? "Đã lưu tạm" : "Đã tải mới"}
          </Text>
        </View>

        <Button
          accessibilityRole="button"
          variant="outline"
          size="sm"
          disabled={isClearingCache}
          onPress={handleClearCache}
          className="h-9 rounded-xl border-slate-700 bg-slate-900 px-3"
        >
          <Text className="text-xs font-semibold text-amber-300">
            {isClearingCache ? "Đang xóa..." : "Xóa cache"}
          </Text>
        </Button>
      </View>

      {banner ? (
        <View className="px-4 pt-2.5">
          <StatusBanner tone={banner.tone} title={banner.title} message={banner.message} />
        </View>
      ) : null}

      {/* Main Content */}
      <View className="flex-1">{renderViewerBody()}</View>

      {/* Bottom Controls */}
      <View className="gap-3 border-t border-slate-800/80 bg-slate-950 px-4 py-3">
        <View className="gap-0.5">
          <Text
            numberOfLines={1}
            ellipsizeMode="middle"
            className="text-sm font-semibold text-slate-50"
          >
            {activeItem.name}
          </Text>
          <Text numberOfLines={1} className="text-[11px] text-slate-400">
            {formatBytes(activeItem.sizeBytes)} • {formatMemoryDate(activeItem.createdTime)} •{" "}
            {activeItem.uploadedBy}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          {items.length > 1 && activeItem.kind !== "audio" ? (
            <>
              <Button
                accessibilityRole="button"
                variant="outline"
                size="sm"
                disabled={!hasPrev}
                onPress={handlePrev}
                className="h-10 rounded-xl border-slate-700 bg-slate-900 px-3"
              >
                <Text className="text-xs font-semibold text-slate-100">Trước</Text>
              </Button>
              <Button
                accessibilityRole="button"
                variant="outline"
                size="sm"
                disabled={!hasNext}
                onPress={handleNext}
                className="h-10 rounded-xl border-slate-700 bg-slate-900 px-3"
              >
                <Text className="text-xs font-semibold text-slate-100">Sau</Text>
              </Button>
            </>
          ) : null}

          <Button
            accessibilityRole="button"
            disabled={isSaving || isLoadingMedia}
            onPress={() => {
              void handleDownloadToDevice();
            }}
            className="h-10 flex-1 rounded-xl bg-blue-600 active:bg-blue-700"
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text className="text-xs font-semibold text-white">Tải về máy</Text>
            )}
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
};
