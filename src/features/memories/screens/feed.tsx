import { Button } from "@components/button";
import { NoticeBox } from "@components/notice-box";
import { Screen } from "@components/screen";
import { StatusBanner } from "@components/status-banner";
import { useAuth } from "@features/auth";
import { useSavedRootFolderConfig } from "@features/drive";
import { clearAllMediaCaches, getMediaCacheSummary } from "@features/player/cache";
import { UploadQueuePanel, useUploadQueue } from "@features/uploads";
import type { AuthStackParamList } from "@navigation/screen-types";
import { AppScreen } from "@navigation/screen-types";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { FlashList, type ListRenderItemInfo } from "@shopify/flash-list";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  Text,
  View,
} from "react-native";

import { MemoryCard } from "../components/memory-card";
import { MemoryFilterBar } from "../components/memory-filter-bar";
import { formatBytes, formatMemoryDate } from "../format";
import { useMemoriesFeed } from "../hooks/use-memories-feed";
import type { MemoryFilter, MemoryItem } from "../types";

type FeedNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  AppScreen.Feed
>;

const ItemSeparator = () => <View className="h-3" />;

export const Feed = () => {
  const navigation = useNavigation<FeedNavigationProp>();
  const { state, getValidAccessToken, markSessionExpired, signOut } = useAuth();
  const savedConfigQuery = useSavedRootFolderConfig();

  const [filter, setFilter] = useState<MemoryFilter>("all");
  const [thumbnailToken, setThumbnailToken] = useState<string | null>(null);
  const [cacheBytes, setCacheBytes] = useState(0);
  const [cacheFileCount, setCacheFileCount] = useState(0);
  const [isClearingCache, setIsClearingCache] = useState(false);

  const refreshCacheStats = useCallback(() => {
    const stats = getMediaCacheSummary();
    setCacheBytes(stats.totalBytes);
    setCacheFileCount(stats.fileCount);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshCacheStats();
    }, [refreshCacheStats]),
  );

  const isAuthenticated = state.status === "authenticated";
  const isGoogleSession = isAuthenticated && state.mode === "google";
  const savedConfig = savedConfigQuery.data ?? null;

  useEffect(() => {
    if (!isGoogleSession) {
      setThumbnailToken(null);
      return;
    }

    let isMounted = true;
    void getValidAccessToken().then((token) => {
      if (isMounted) {
        setThumbnailToken(token);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isGoogleSession, getValidAccessToken]);

  const feed = useMemoriesFeed({
    config: savedConfig,
    filter,
    enabled: isGoogleSession && Boolean(savedConfig),
    getAccessToken: getValidAccessToken,
    onUnauthorized: markSessionExpired,
  });

  const uploads = useUploadQueue({
    config: savedConfig,
    enabled: isGoogleSession && Boolean(savedConfig),
    getAccessToken: getValidAccessToken,
    onUnauthorized: markSessionExpired,
  });

  const canUpload = isGoogleSession && Boolean(savedConfig);

  const handleOpenSetup = useCallback(() => {
    navigation.navigate(AppScreen.Setup);
  }, [navigation]);

  const handleOpenMemory = useCallback(
    (item: MemoryItem) => {
      navigation.navigate(AppScreen.MediaViewer, {
        initialItem: item,
        items: feed.items,
      });
    },
    [navigation, feed.items],
  );

  const handleClearMediaCache = useCallback(() => {
    if (isClearingCache) {
      return;
    }

    Alert.alert(
      "Xóa bộ nhớ đệm media?",
      cacheFileCount > 0
        ? `Sẽ xóa ${cacheFileCount} tệp đã lưu tạm (${formatBytes(cacheBytes)}). Bạn có thể tải lại từ Google Drive bất cứ lúc nào.`
        : "Bộ nhớ đệm media hiện đang trống. Vẫn tiếp tục dọn dẹp cache trình phát video?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa cache",
          style: "destructive",
          onPress: () => {
            setIsClearingCache(true);
            void clearAllMediaCaches()
              .then((freed) => {
                refreshCacheStats();
                Alert.alert(
                  "Đã xóa bộ nhớ đệm",
                  freed.fileCount > 0
                    ? `Đã giải phóng ${formatBytes(freed.totalBytes)} (${freed.fileCount} tệp).`
                    : "Bộ nhớ đệm media đã được dọn sạch.",
                );
              })
              .finally(() => {
                setIsClearingCache(false);
              });
          },
        },
      ],
    );
  }, [isClearingCache, cacheFileCount, cacheBytes, refreshCacheStats]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<MemoryItem>) => (
      <MemoryCard
        item={item}
        accessToken={thumbnailToken}
        onPress={handleOpenMemory}
      />
    ),
    [thumbnailToken, handleOpenMemory],
  );

  const keyExtractor = useCallback((item: MemoryItem) => item.driveFileId, []);

  const handleEndReached = useCallback(() => {
    void feed.fetchNextPage();
  }, [feed]);

  const handleRefresh = useCallback(() => {
    void feed.refresh();
  }, [feed]);

  if (!isAuthenticated) {
    return null;
  }

  const listHeader = (
    <View className="gap-3 pb-3">
      {!isGoogleSession ? (
        <NoticeBox tone="warning">
          <Text className="text-xs font-semibold text-amber-900 dark:text-amber-200">
            Chế độ Dev Email (chưa có token Google Drive)
          </Text>
          <Text className="mt-0.5 text-xs leading-5 text-amber-800 dark:text-amber-300">
            Đăng xuất và đăng nhập bằng Google OAuth để tải danh sách kỉ niệm thật từ Google Drive.
          </Text>
        </NoticeBox>
      ) : null}

      {uploads.noticeMessage ? (
        <NoticeBox tone="warning">
          <View className="flex-row items-start justify-between gap-2">
            <Text className="flex-1 text-xs leading-5 text-amber-900 dark:text-amber-200">
              {uploads.noticeMessage}
            </Text>
            <Button
              accessibilityRole="button"
              variant="outline"
              size="sm"
              onPress={uploads.dismissNotice}
              className="h-6 rounded-md px-1"
            >
              <Text className="text-[10px] font-semibold text-amber-900 dark:text-amber-200">
                Đóng
              </Text>
            </Button>
          </View>
        </NoticeBox>
      ) : null}

      <UploadQueuePanel
        items={uploads.items}
        hasFinishedItems={uploads.summary.finishedCount > 0}
        onRetry={uploads.retryItem}
        onRemove={uploads.removeItem}
        onClearFinished={uploads.clearFinished}
      />

      {feed.isUsingCacheFallback && feed.cacheUpdatedAt ? (
        <NoticeBox tone="info">
          <Text className="text-xs font-semibold text-blue-900 dark:text-blue-100">
            Đang hiển thị dữ liệu lưu tạm trên máy
          </Text>
          <Text className="mt-0.5 text-xs leading-5 text-blue-800 dark:text-blue-200">
            Cập nhật lần cuối: {formatMemoryDate(feed.cacheUpdatedAt)}. Kéo xuống để đồng bộ lại với Google Drive.
          </Text>
        </NoticeBox>
      ) : null}

      {feed.error ? (
        <StatusBanner
          tone={feed.error.kind === "forbidden" ? "warning" : "error"}
          title={
            feed.error.kind === "network_error"
              ? "Không có kết nối mạng"
              : feed.error.kind === "forbidden"
                ? "Không có quyền truy cập (403)"
                : "Không tải được danh sách kỉ niệm"
          }
          message={feed.error.message}
        />
      ) : null}

      {feed.skippedCount > 0 ? (
        <Text className="text-xs text-slate-500 dark:text-slate-400">
          Đã bỏ qua {feed.skippedCount} tệp không hỗ trợ hoặc không đúng định dạng.
        </Text>
      ) : null}
    </View>
  );

  const listFooter = feed.isFetchingNextPage ? (
    <View className="items-center justify-center py-5">
      <ActivityIndicator size="small" color="#2563eb" />
      <Text className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        Đang tải thêm kỉ niệm...
      </Text>
    </View>
  ) : feed.items.length > 0 && !feed.hasNextPage ? (
    <View className="items-center justify-center py-5">
      <Text className="text-xs text-slate-400 dark:text-slate-500">
        Đã hiển thị toàn bộ {feed.items.length} kỉ niệm
      </Text>
    </View>
  ) : (
    <View className="h-6" />
  );

  const listEmpty = () => {
    if (savedConfigQuery.isLoading || feed.isLoading) {
      return (
        <View className="items-center justify-center gap-3 py-16">
          <ActivityIndicator size="large" color="#2563eb" />
          <Text className="text-sm text-slate-500 dark:text-slate-400">
            Đang tải kỉ niệm từ Google Drive...
          </Text>
        </View>
      );
    }

    if (!savedConfig) {
      return (
        <View className="items-center justify-center gap-3 rounded-3xl border border-dashed border-slate-300 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
          <Text className="text-center text-base font-semibold text-slate-900 dark:text-slate-50">
            Chưa cấu hình thư mục Google Drive
          </Text>
          <Text className="text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
            Hãy kết nối thư mục gia đình ở màn Cấu hình để bắt đầu duyệt ảnh, video và âm thanh.
          </Text>
          <Button
            accessibilityRole="button"
            onPress={handleOpenSetup}
            className="mt-1 h-10 rounded-xl bg-blue-600 px-5 active:bg-blue-700"
          >
            <Text className="text-xs font-semibold text-white">Mở cấu hình Drive</Text>
          </Button>
        </View>
      );
    }

    if (feed.error) {
      return (
        <View className="items-center justify-center gap-3 py-12">
          <Button
            accessibilityRole="button"
            onPress={handleRefresh}
            className="h-10 rounded-xl bg-blue-600 px-5 active:bg-blue-700"
          >
            <Text className="text-xs font-semibold text-white">Thử tải lại</Text>
          </Button>
        </View>
      );
    }

    return (
      <View className="items-center justify-center gap-2 rounded-3xl border border-dashed border-slate-300 bg-white p-8 dark:border-slate-700 dark:bg-slate-900">
        <Text className="text-center text-base font-semibold text-slate-900 dark:text-slate-50">
          Chưa có kỉ niệm nào
        </Text>
        <Text className="text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
          {filter === "all"
            ? "Thư mục images/, videos/, audio/ hiện chưa có tệp media nào."
            : "Chưa có tệp nào thuộc loại media này. Thử chuyển sang bộ lọc khác."}
        </Text>
      </View>
    );
  };

  return (
    <Screen edges={["top", "left", "right"]}>
      {/* Header */}
      <View className="flex-row items-center justify-between gap-3 px-5 pb-3 pt-3">
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-2xl font-bold text-slate-900 dark:text-slate-50"
          >
            {savedConfig?.rootFolderName ?? "Kỉ niệm gia đình"}
          </Text>
          <Text className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Milestone 4 • Xem, phát & tải media
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <Button
            accessibilityRole="button"
            variant="outline"
            size="sm"
            onPress={handleOpenSetup}
            className="h-9 px-1"
          >
            <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Cấu hình
            </Text>
          </Button>
          <Button
            accessibilityRole="button"
            variant="outline"
            size="sm"
            onPress={() => {
              void signOut();
            }}
            className="h-9 px-1"
          >
            <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Thoát
            </Text>
          </Button>
        </View>
      </View>

      {/* Media filter bar */}
      <MemoryFilterBar value={filter} onChange={setFilter} />

      {/* Upload & cache actions */}
      <View className="gap-2 border-b border-slate-200/70 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
        <View className="flex-row items-center gap-2.5">
          <Button
            accessibilityRole="button"
            disabled={!canUpload}
            onPress={() => {
              void uploads.pickFromGallery();
            }}
            className="h-10 flex-1 rounded-xl bg-blue-600 active:bg-blue-700"
          >
            <Text className="text-xs font-semibold text-white">
              + Ảnh / Video
            </Text>
          </Button>

          <Button
            accessibilityRole="button"
            variant="outline"
            disabled={!canUpload}
            onPress={() => {
              void uploads.pickMediaDocuments();
            }}
            className="h-10 flex-1 rounded-xl bg-white dark:bg-slate-900"
          >
            <Text className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              + Tệp .mp3 / .mp4
            </Text>
          </Button>
        </View>

        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-[11px] text-slate-500 dark:text-slate-400">
            Cache media: {cacheFileCount > 0 ? `${cacheFileCount} tệp • ${formatBytes(cacheBytes)}` : "0 B"}
          </Text>
          <Button
            accessibilityRole="button"
            variant="outline"
            size="sm"
            disabled={isClearingCache}
            onPress={handleClearMediaCache}
            className="h-7 rounded-lg bg-white px-2 dark:bg-slate-900"
          >
            <Text className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {isClearingCache ? "Đang xóa..." : "Xóa cache"}
            </Text>
          </Button>
        </View>
      </View>

      {/* Feed FlashList */}
      <View className="flex-1">
        <FlashList
          data={feed.items}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ItemSeparatorComponent={ItemSeparator}
          ListHeaderComponent={listHeader}
          ListFooterComponent={listFooter}
          ListEmptyComponent={listEmpty}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 }}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={feed.isRefetching && !feed.isFetchingNextPage}
              onRefresh={handleRefresh}
              tintColor="#2563eb"
            />
          }
          showsVerticalScrollIndicator={false}
        />
      </View>
    </Screen>
  );
};
