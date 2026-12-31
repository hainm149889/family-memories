import { cn } from "@utils/style";
import { memo } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";

export type SeparatorProps = Pick<ViewProps, "className" | "style"> & {
  type?: "line" | "dashed";
  orientation?: "horizontal" | "vertical";
  thickness?: 1 | 2 | 3;
};

export const Separator = memo(
  ({
    className,
    style,
    orientation = "horizontal",
    thickness = 1,
    type = "line",
  }: SeparatorProps) => {
    const dimensionStyle =
      orientation === "horizontal"
        ? { height: type === "line" ? StyleSheet.hairlineWidth * thickness : 0 }
        : { width: type === "line" ? StyleSheet.hairlineWidth * thickness : 0 };

    const baseClassName =
      type === "line"
        ? orientation === "horizontal"
          ? "w-full bg-slate-200 dark:bg-slate-800"
          : "h-full bg-slate-200 dark:bg-slate-800"
        : orientation === "horizontal"
          ? "w-full border-t border-dashed border-slate-200 dark:border-slate-800"
          : "h-full border-l border-dashed border-slate-200 dark:border-slate-800";

    return (
      <View
        className={cn(baseClassName, className)}
        style={[dimensionStyle, style]}
      />
    );
  },
);

Separator.displayName = "Separator";
