import { Button } from "@components/button";
import { MEMORY_KIND_META, formatBytes } from "@features/memories";
import { RESUMABLE_UPLOAD_THRESHOLD_BYTES } from "@services/drive";
import { cn } from "@utils/style";
import { memo } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import type { UploadItem } from "../types";

interface UploadQueuePanelProps {
  items: readonly UploadItem[];
  hasFinishedItems: boolean;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClearFinished: () => void;
}

const STATUS_BADGE_MAP: Record<
  UploadItem["status"],
  { label: string; bgClass: string; textClass: string }
> = {
  queued: {
    label: "Đang chờ",
    bgClass: "bg-slate-100 dark:bg-slate-800",
    textClass: "text-slate-600 dark:text-slate-300",
  },
  checking_duplicate: {
    label: "Kiểm tra trùng",
    bgClass: "bg-blue-100 dark:bg-blue-900/50",
    textClass: "text-blue-700 dark:text-blue-200",
  },
  uploading: {
    label: "Đang tải lên",
    bgClass: "bg-blue-100 dark:bg-blue-900/50",
    textClass: "text-blue-700 dark:text-blue-200",
  },
  completed: {
    label: "Hoàn tất",
    bgClass: "bg-emerald-100 dark:bg-emerald-900/50",
    textClass: "text-emerald-700 dark:text-emerald-200",
  },
  duplicate: {
    label: "Đã tồn tại",
    bgClass: "bg-amber-100 dark:bg-amber-900/50",
    textClass: "text-amber-800 dark:text-amber-200",
  },
  error: {
    label: "Lỗi",
    bgClass: "bg-rose-100 dark:bg-rose-900/50",
    textClass: "text-rose-700 dark:text-rose-200",
  },
};

const UploadQueueRow = memo(
  ({
    item,
    onRetry,
    onRemove,
  }: {
    item: UploadItem;
    onRetry: (id: string) => void;
    onRemove: (id: string) => void;
  }) => {
    const kindMeta = MEMORY_KIND_META[item.kind];
    const statusMeta = STATUS_BADGE_MAP[item.status];
    const percent = Math.round(Math.max(0, Math.min(1, item.progress)) * 100);
    const isActive =
      item.status === "checking_duplicate" || item.status === "uploading";
    const isResumable =
      Boolean(item.resumableSessionUri) ||
      item.sizeBytes > RESUMABLE_UPLOAD_THRESHOLD_BYTES;

    return (
      <View className="gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
        <View className="flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-2">
            <View className={cn("rounded-full px-2 py-0.5", kindMeta.accentBgClass)}>
              <Text className={cn("text-[10px] font-semibold", kindMeta.accentTextClass)}>
                {kindMeta.label}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              ellipsizeMode="middle"
              className="flex-1 text-xs font-semibold text-slate-900 dark:text-slate-50"
            >
              {item.name}
            </Text>
          </View>

          <View className={cn("flex-row items-center gap-1 rounded-full px-2 py-0.5", statusMeta.bgClass)}>
            {isActive ? <ActivityIndicator size="small" color="#2563eb" /> : null}
            <Text className={cn("text-[10px] font-semibold", statusMeta.textClass)}>
              {statusMeta.label}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-[11px] text-slate-500 dark:text-slate-400">
            {formatBytes(item.sizeBytes)}
            {isResumable ? " • Resumable" : ""}
            {item.status === "uploading" ? ` • ${percent}%` : ""}
          </Text>

          <View className="flex-row items-center gap-2">
            {item.status === "error" ? (
              <Button
                accessibilityRole="button"
                size="sm"
                onPress={() => onRetry(item.id)}
                className="h-7 rounded-lg bg-blue-600 px-1 active:bg-blue-700"
              >
                <Text className="text-[11px] font-semibold text-white">
                  {item.resumableSessionUri ? "Tiếp tục" : "Thử lại"}
                </Text>
              </Button>
            ) : null}

            {!isActive ? (
              <Button
                accessibilityRole="button"
                variant="outline"
                size="sm"
                onPress={() => onRemove(item.id)}
                className="h-7 rounded-lg px-1"
              >
                <Text className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Ẩn
                </Text>
              </Button>
            ) : null}
          </View>
        </View>

        {item.status === "uploading" || (item.status === "error" && item.bytesUploaded > 0) ? (
          <View className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <View
              style={{ width: `${percent}%` }}
              className={cn(
                "h-full rounded-full",
                item.status === "error" ? "bg-rose-500" : "bg-blue-600",
              )}
            />
          </View>
        ) : null}

        {item.status === "duplicate" ? (
          <Text className="text-[11px] text-amber-800 dark:text-amber-300">
            {item.duplicateReason === "md5"
              ? `Bỏ qua vì trùng mã MD5 với "${item.duplicateFileName ?? item.name}".`
              : `Bỏ qua vì trùng tên và dung lượng với "${item.duplicateFileName ?? item.name}".`}
          </Text>
        ) : null}

        {item.status === "error" && item.errorMessage ? (
          <Text className="text-[11px] leading-4 text-rose-700 dark:text-rose-300">
            {item.errorMessage}
          </Text>
        ) : null}
      </View>
    );
  },
);

UploadQueueRow.displayName = "UploadQueueRow";

export const UploadQueuePanel = memo(
  ({
    items,
    hasFinishedItems,
    onRetry,
    onRemove,
    onClearFinished,
  }: UploadQueuePanelProps) => {
    if (items.length === 0) {
      return null;
    }

    return (
      <View className="gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-xs font-bold text-slate-900 dark:text-slate-50">
            Hàng đợi tải lên ({items.length})
          </Text>

          {hasFinishedItems ? (
            <Button
              accessibilityRole="button"
              variant="outline"
              size="sm"
              onPress={onClearFinished}
              className="h-7 rounded-lg px-1"
            >
              <Text className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Dọn mục đã xong
              </Text>
            </Button>
          ) : null}
        </View>

        <View className="gap-2">
          {items.map((item) => (
            <UploadQueueRow
              key={item.id}
              item={item}
              onRetry={onRetry}
              onRemove={onRemove}
            />
          ))}
        </View>
      </View>
    );
  },
);

UploadQueuePanel.displayName = "UploadQueuePanel";
