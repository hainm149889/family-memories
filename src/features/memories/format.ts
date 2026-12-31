import type { MemoryFilter, MemoryKind } from "./types";

export const MEMORY_FILTER_OPTIONS: ReadonlyArray<{ value: MemoryFilter; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "image", label: "Ảnh" },
  { value: "video", label: "Video" },
  { value: "audio", label: "Âm thanh" },
];

export const MEMORY_KIND_META: Record<
  MemoryKind,
  {
    label: string;
    shortBadge: string;
    accentBgClass: string;
    accentTextClass: string;
    placeholderBgClass: string;
  }
> = {
  image: {
    label: "Ảnh",
    shortBadge: "IMG",
    accentBgClass: "bg-sky-100 dark:bg-sky-900/50",
    accentTextClass: "text-sky-700 dark:text-sky-200",
    placeholderBgClass: "bg-sky-50 dark:bg-sky-950/60",
  },
  video: {
    label: "Video",
    shortBadge: "VID",
    accentBgClass: "bg-violet-100 dark:bg-violet-900/50",
    accentTextClass: "text-violet-700 dark:text-violet-200",
    placeholderBgClass: "bg-violet-50 dark:bg-violet-950/60",
  },
  audio: {
    label: "Âm thanh",
    shortBadge: "AUD",
    accentBgClass: "bg-emerald-100 dark:bg-emerald-900/50",
    accentTextClass: "text-emerald-700 dark:text-emerald-200",
    placeholderBgClass: "bg-emerald-50 dark:bg-emerald-950/60",
  },
};

export function formatBytes(bytes: number): string {
  if (bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const formatted = value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1);
  return `${formatted} ${units[unitIndex]}`;
}

export function formatMemoryDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes}`;
}
