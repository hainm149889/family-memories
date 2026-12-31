import { Pressable } from "@components/pressable";
import { cn } from "@utils/style";
import { memo, useState } from "react";
import { Image, Text, View } from "react-native";

import { formatBytes, formatMemoryDate, MEMORY_KIND_META } from "../format";
import type { MemoryItem } from "../types";

interface MemoryCardProps {
  item: MemoryItem;
  accessToken: string | null;
  onPress?: (item: MemoryItem) => void;
}

export const MemoryCard = memo(({ item, accessToken, onPress }: MemoryCardProps) => {
  const [imageFailed, setImageFailed] = useState(false);
  const meta = MEMORY_KIND_META[item.kind];

  const showThumbnail =
    Boolean(item.thumbnailLink) && !imageFailed && item.kind !== "audio";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mở ${meta.label.toLowerCase()} ${item.name}`}
      disabled={!onPress}
      onPress={() => onPress?.(item)}
      className="flex-row items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3 active:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:active:bg-slate-800/80"
    >
      {/* Thumbnail / Kind placeholder */}
      <View
        className={cn(
          "h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/70 dark:border-slate-700",
          meta.placeholderBgClass,
        )}
      >
        {showThumbnail && item.thumbnailLink ? (
          <Image
            source={
              accessToken
                ? {
                    uri: item.thumbnailLink,
                    headers: { Authorization: `Bearer ${accessToken}` },
                  }
                : { uri: item.thumbnailLink }
            }
            resizeMode="cover"
            className="h-full w-full"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Text className={cn("text-xs font-bold tracking-wide", meta.accentTextClass)}>
            {meta.shortBadge}
          </Text>
        )}
      </View>

      {/* Metadata */}
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <View className={cn("rounded-full px-2 py-0.5", meta.accentBgClass)}>
            <Text className={cn("text-[10px] font-semibold", meta.accentTextClass)}>
              {meta.label}
            </Text>
          </View>
          <Text className="text-[11px] text-slate-500 dark:text-slate-400">
            {formatBytes(item.sizeBytes)}
          </Text>
        </View>

        <Text
          numberOfLines={1}
          ellipsizeMode="middle"
          className="text-sm font-semibold text-slate-900 dark:text-slate-50"
        >
          {item.name}
        </Text>

        <Text
          numberOfLines={1}
          className="text-xs text-slate-500 dark:text-slate-400"
        >
          {formatMemoryDate(item.createdTime)} • {item.uploadedBy}
        </Text>
      </View>

      <View className="shrink-0 pl-1">
        <Text className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
          {item.kind === "image" ? "Xem" : "Phát"}
        </Text>
      </View>
    </Pressable>
  );
});

MemoryCard.displayName = "MemoryCard";
