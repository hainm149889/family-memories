import { cn } from "@utils/style";
import { memo, type PropsWithChildren } from "react";
import { View, type ViewProps } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

export type ScreenProps = PropsWithChildren<
  Pick<ViewProps, "className" | "style"> & {
    /**
     * Enables safe area padding inside the screen wrapper.
     * Defaults to true.
     */
    safeArea?: boolean;
    edges?: readonly Edge[];
  }
>;

/**
 * Root screen wrapper with safe area handling compatible with uniwind@1.6.4.
 * Outer View handles className (background, flex), inner SafeAreaView uses inline style.
 */
export const Screen = memo(
  ({ className, style, safeArea = true, edges, children }: ScreenProps) => {
    return (
      <View
        className={cn("flex-1 bg-slate-50 dark:bg-slate-950", className)}
        style={style}
      >
        {safeArea ? (
          <SafeAreaView style={{ flex: 1 }} edges={edges}>
            {children}
          </SafeAreaView>
        ) : (
          children
        )}
      </View>
    );
  },
);
