import {
  DEFAULT_DRIVE_PAGE_SIZE,
  listDriveFilesInFolders,
  type DriveApiError,
  type RootFolderConfig,
} from "@services/drive";
import {
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
} from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import {
  loadMemoriesFeedCache,
  saveMemoriesFeedCache,
  type MemoryFeedCache,
  type MemoryFeedPage,
} from "../cache";
import {
  getTargetFolderIdsForFilter,
  mapDriveFilesToMemories,
  matchesMemoryFilter,
} from "../mapper";
import type { MemoryFilter, MemoryItem } from "../types";

export const MEMORIES_QUERY_KEYS = {
  all: ["memories"] as const,
  feed: (rootFolderId: string, filter: MemoryFilter) =>
    ["memories", "feed", rootFolderId, filter] as const,
  cache: (rootFolderId: string, filter: MemoryFilter) =>
    ["memories", "cache", rootFolderId, filter] as const,
};

export class MemoriesFeedError extends Error {
  readonly driveError: DriveApiError;

  constructor(driveError: DriveApiError) {
    super(driveError.message);
    this.name = "MemoriesFeedError";
    this.driveError = driveError;
  }
}

interface UseMemoriesFeedParams {
  config: RootFolderConfig | null;
  filter: MemoryFilter;
  enabled: boolean;
  getAccessToken: () => Promise<string | null>;
  onUnauthorized: (reason: string) => void;
}

export interface UseMemoriesFeedResult {
  items: MemoryItem[];
  skippedCount: number;
  isLoading: boolean;
  isRefetching: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  isUsingCacheFallback: boolean;
  cacheUpdatedAt: string | null;
  error: DriveApiError | null;
  fetchNextPage: () => Promise<void>;
  refresh: () => Promise<void>;
}

function flattenUniqueItems(pages: readonly MemoryFeedPage[]): MemoryItem[] {
  const seen = new Set<string>();
  const result: MemoryItem[] = [];

  for (const page of pages) {
    for (const item of page.items) {
      if (seen.has(item.driveFileId)) {
        continue;
      }
      seen.add(item.driveFileId);
      result.push(item);
    }
  }

  return result;
}

export const useMemoriesFeed = ({
  config,
  filter,
  enabled,
  getAccessToken,
  onUnauthorized,
}: UseMemoriesFeedParams): UseMemoriesFeedResult => {
  const rootFolderId = config?.rootFolderId ?? "";

  const cacheQuery = useQuery<MemoryFeedCache | null>({
    queryKey: MEMORIES_QUERY_KEYS.cache(rootFolderId, filter),
    queryFn: () => loadMemoriesFeedCache(rootFolderId, filter),
    enabled: Boolean(rootFolderId),
    staleTime: Infinity,
  });

  const feedQuery = useInfiniteQuery<
    MemoryFeedPage,
    MemoriesFeedError,
    InfiniteData<MemoryFeedPage, string | undefined>,
    ReturnType<typeof MEMORIES_QUERY_KEYS.feed>,
    string | undefined
  >({
    queryKey: MEMORIES_QUERY_KEYS.feed(rootFolderId, filter),
    enabled: enabled && Boolean(config),
    initialPageParam: undefined,
    queryFn: async ({ pageParam, signal }) => {
      if (!config) {
        return { items: [], nextPageToken: null, skippedCount: 0 };
      }

      const folderIds = getTargetFolderIdsForFilter(config, filter);
      const response = await listDriveFilesInFolders({
        folderIds,
        pageToken: pageParam,
        pageSize: DEFAULT_DRIVE_PAGE_SIZE,
        signal,
        getAccessToken,
        onUnauthorized,
      });

      if (!response.ok) {
        throw new MemoriesFeedError(response.error);
      }

      const mapped = mapDriveFilesToMemories(response.data.files);
      const filteredItems = mapped.items.filter((item) => matchesMemoryFilter(item, filter));

      return {
        items: filteredItems,
        nextPageToken: response.data.nextPageToken ?? null,
        skippedCount: mapped.skippedCount,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPageToken ?? undefined,
    staleTime: 60 * 1000,
  });

  const livePages = feedQuery.data?.pages;

  useEffect(() => {
    if (!rootFolderId || !livePages || livePages.length === 0) {
      return;
    }

    void saveMemoriesFeedCache(rootFolderId, filter, livePages);
  }, [rootFolderId, filter, livePages]);

  const cachedPages = cacheQuery.data?.pages;
  const hasLiveData = Boolean(livePages && livePages.length > 0);
  const isUsingCacheFallback = !hasLiveData && Boolean(cachedPages && cachedPages.length > 0);

  const effectivePages = hasLiveData ? livePages : cachedPages;

  const items = useMemo(
    () => (effectivePages ? flattenUniqueItems(effectivePages) : []),
    [effectivePages],
  );

  const skippedCount = useMemo(
    () =>
      effectivePages
        ? effectivePages.reduce((sum, page) => sum + page.skippedCount, 0)
        : 0,
    [effectivePages],
  );

  const error: DriveApiError | null = feedQuery.error?.driveError ?? null;

  const fetchNextPage = async (): Promise<void> => {
    if (!feedQuery.hasNextPage || feedQuery.isFetchingNextPage || !enabled) {
      return;
    }
    await feedQuery.fetchNextPage();
  };

  const refresh = async (): Promise<void> => {
    if (!enabled) {
      return;
    }
    await feedQuery.refetch();
  };

  return {
    items,
    skippedCount,
    isLoading:
      !isUsingCacheFallback && (feedQuery.isLoading || (cacheQuery.isLoading && !hasLiveData)),
    isRefetching: feedQuery.isRefetching,
    isFetchingNextPage: feedQuery.isFetchingNextPage,
    hasNextPage: Boolean(feedQuery.hasNextPage),
    isUsingCacheFallback,
    cacheUpdatedAt: cacheQuery.data?.updatedAt ?? null,
    error,
    fetchNextPage,
    refresh,
  };
};
