import { cn, tv, type VariantProps } from "@utils/style";
import type { PropsWithChildren, ReactNode } from "react";
import { Text, View, type ViewProps } from "react-native";

export const noticeBoxStyles = tv({
  base: "flex-row items-start gap-x-2.5 rounded-xl border px-3 py-2.5",
  variants: {
    tone: {
      info: "border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/40",
      success: "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40",
      warning: "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40",
      error: "border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40",
    },
  },
  defaultVariants: {
    tone: "warning",
  },
});

const DEFAULT_BADGE: Record<NonNullable<NoticeBoxVariants["tone"]>, string> = {
  info: "i",
  success: "✓",
  warning: "!",
  error: "✕",
};

const BADGE_BG: Record<NonNullable<NoticeBoxVariants["tone"]>, string> = {
  info: "bg-blue-600",
  success: "bg-emerald-600",
  warning: "bg-amber-600",
  error: "bg-rose-600",
};

export type NoticeBoxVariants = VariantProps<typeof noticeBoxStyles>;

export type NoticeBoxProps = PropsWithChildren<
  ViewProps &
    NoticeBoxVariants & {
      icon?: ReactNode;
    }
>;

export const NoticeBox = ({
  children,
  className = "",
  tone = "warning",
  icon,
  ...rest
}: NoticeBoxProps) => {
  const resolvedTone = tone ?? "warning";

  return (
    <View {...rest} className={cn(noticeBoxStyles({ tone: resolvedTone }), className)}>
      {icon !== undefined ? (
        icon
      ) : (
        <View
          className={cn(
            "mt-0.5 h-4 w-4 items-center justify-center rounded-full",
            BADGE_BG[resolvedTone],
          )}
        >
          <Text className="text-[10px] font-bold text-white">
            {DEFAULT_BADGE[resolvedTone]}
          </Text>
        </View>
      )}
      <View className="flex-1">{children}</View>
    </View>
  );
};

NoticeBox.displayName = "NoticeBox";
