import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";

import { MemoryItemSchema } from "./schemas";
import type { MemoryFilter } from "./types";

const MEMORY_FEED_CACHE_PREFIX = "family_memories_feed_cache_v1:";

export const MemoryFeedPageSchema = z.object({
  items: z.array(MemoryItemSchema),
  nextPageToken: z.string().nullable(),
  skippedCount: z.number().int().nonnegative().default(0),
});

export const MemoryFeedCacheSchema = z.object({
  updatedAt: z.string().min(1),
  rootFolderId: z.string().min(1),
  filter: z.enum(["all", "image", "video", "audio"]),
  pages: z.array(MemoryFeedPageSchema),
});

export type MemoryFeedPage = z.infer<typeof MemoryFeedPageSchema>;
export type MemoryFeedCache = z.infer<typeof MemoryFeedCacheSchema>;

function buildCacheKey(rootFolderId: string, filter: MemoryFilter): string {
  return `${MEMORY_FEED_CACHE_PREFIX}${rootFolderId}:${filter}`;
}

export async function loadMemoriesFeedCache(
  rootFolderId: string,
  filter: MemoryFilter,
): Promise<MemoryFeedCache | null> {
  const key = buildCacheKey(rootFolderId, filter);
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) {
      return null;
    }

    const parsedJson: unknown = JSON.parse(raw);
    const result = MemoryFeedCacheSchema.safeParse(parsedJson);
    if (!result.success) {
      await AsyncStorage.removeItem(key);
      return null;
    }

    return result.data;
  } catch {
    return null;
  }
}

export async function saveMemoriesFeedCache(
  rootFolderId: string,
  filter: MemoryFilter,
  pages: readonly MemoryFeedPage[],
): Promise<void> {
  const key = buildCacheKey(rootFolderId, filter);
  const payload: MemoryFeedCache = {
    updatedAt: new Date().toISOString(),
    rootFolderId,
    filter,
    pages: pages.slice(0, 5), // Cap persisted pages to avoid bloating AsyncStorage
  };

  try {
    await AsyncStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Non-fatal: cache persistence should not break feed rendering
  }
}

export async function clearMemoriesFeedCache(): Promise<void> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter((key) => key.startsWith(MEMORY_FEED_CACHE_PREFIX));
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }
  } catch {
    // Ignore cache cleanup errors
  }
}
