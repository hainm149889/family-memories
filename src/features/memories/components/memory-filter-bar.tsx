import { Pressable } from "@components/pressable";
import { cn } from "@utils/style";
import { memo } from "react";
import { ScrollView, Text, View } from "react-native";

import { MEMORY_FILTER_OPTIONS } from "../format";
import type { MemoryFilter } from "../types";

interface MemoryFilterBarProps {
  value: MemoryFilter;
  onChange: (next: MemoryFilter) => void;
}

export const MemoryFilterBar = memo(({ value, onChange }: MemoryFilterBarProps) => {
  return (
    <View className="border-b border-slate-200/80 bg-slate-50 py-2.5 dark:border-slate-800 dark:bg-slate-950">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="flex-row items-center gap-2 px-5"
      >
        {MEMORY_FILTER_OPTIONS.map((option) => {
          const isActive = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => onChange(option.value)}
              className={cn(
                "rounded-full border px-4 py-1.5",
                isActive
                  ? "border-blue-600 bg-blue-600"
                  : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900",
              )}
            >
              <Text
                className={cn(
                  "text-xs font-semibold",
                  isActive
                    ? "text-white"
                    : "text-slate-700 dark:text-slate-200",
                )}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

MemoryFilterBar.displayName = "MemoryFilterBar";
