import { useThrottle } from "@hooks/use-throttle";
import { forwardRef, type ComponentRef } from "react";
import {
  Pressable as RNPressable,
  type GestureResponderEvent,
  type PressableProps as RNPressableProps,
} from "react-native";
import Animated, { type AnimatedProps } from "react-native-reanimated";

export type PressableProps = {
  throttleMs?: number;
  onPress?: ((event: GestureResponderEvent) => unknown) | null;
} & Omit<RNPressableProps, "onPress">;

export type AnimatedPressableProps = AnimatedProps<PressableProps>;

export const Pressable = forwardRef<
  ComponentRef<typeof RNPressable>,
  PressableProps
>(({ throttleMs = 200, onPress, ...rest }, ref) => {
  const [handlePress] = useThrottle({
    throttleMs,
    onPress,
  });

  return <RNPressable onPress={handlePress} {...rest} ref={ref} />;
});

Pressable.displayName = "Pressable";

export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
