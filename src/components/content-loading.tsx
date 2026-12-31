import { Separator } from "@components/separator";
import { cn } from "@utils/style";
import { memo, useEffect } from "react";
import { View, type ViewProps } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

export type ContentLoadingProps = ViewProps & {
  /**
   * Number of horizontal separator lines rendered over the shimmer block.
   * @default 0
   */
  separatorNum?: number;
};

export const ContentLoading = memo<ContentLoadingProps>(
  ({ className, separatorNum = 0, ...rest }) => {
    const pulse = useSharedValue(1);
    const reducedMotion = useReducedMotion();

    useEffect(() => {
      if (!reducedMotion) {
        pulse.value = withRepeat(
          withTiming(0.35, {
            duration: 900,
            easing: Easing.inOut(Easing.ease),
          }),
          -1,
          true,
        );
      } else {
        pulse.value = 1;
      }
    }, [pulse, reducedMotion]);

    const pulseStyle = useAnimatedStyle(() => ({
      opacity: pulse.value,
    }));

    return (
      <Animated.View
        {...rest}
        className={cn("overflow-hidden rounded-xl", className)}
        entering={FadeIn}
        exiting={FadeOut}
      >
        <Animated.View
          className="absolute inset-0 bg-slate-200 dark:bg-slate-800"
          style={pulseStyle}
          pointerEvents="none"
        />

        {separatorNum > 0 ? (
          <View
            className="absolute inset-0 flex-col justify-evenly"
            pointerEvents="none"
          >
            {Array.from({ length: separatorNum }).map((_, index) => (
              <Separator key={index} orientation="horizontal" />
            ))}
          </View>
        ) : null}
      </Animated.View>
    );
  },
);

ContentLoading.displayName = "ContentLoading";
