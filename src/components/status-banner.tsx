import { Text, View } from "react-native";

export type BannerTone = "info" | "success" | "warning" | "error";

interface StatusBannerProps {
  tone: BannerTone;
  title: string;
  message?: string;
}

const CONTAINER_STYLES: Record<BannerTone, string> = {
  info: "bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-800",
  success: "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800",
  warning: "bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800",
  error: "bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800",
};

const TITLE_STYLES: Record<BannerTone, string> = {
  info: "text-blue-900 dark:text-blue-100",
  success: "text-emerald-900 dark:text-emerald-100",
  warning: "text-amber-900 dark:text-amber-100",
  error: "text-rose-900 dark:text-rose-100",
};

const MESSAGE_STYLES: Record<BannerTone, string> = {
  info: "text-blue-800 dark:text-blue-200",
  success: "text-emerald-800 dark:text-emerald-200",
  warning: "text-amber-800 dark:text-amber-200",
  error: "text-rose-800 dark:text-rose-200",
};

export const StatusBanner = ({ tone, title, message }: StatusBannerProps) => {
  return (
    <View className={`rounded-2xl border px-4 py-3 ${CONTAINER_STYLES[tone]}`}>
      <Text className={`text-sm font-semibold ${TITLE_STYLES[tone]}`}>{title}</Text>
      {message ? (
        <Text className={`mt-1 text-xs leading-5 ${MESSAGE_STYLES[tone]}`}>{message}</Text>
      ) : null}
    </View>
  );
};
