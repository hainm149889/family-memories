import { useCallback, useRef } from "react";

interface UseThrottleOptions<Args extends unknown[]> {
  throttleMs?: number;
  onPress?: ((...args: Args) => unknown) | null;
}

export function useThrottle<Args extends unknown[]>({
  throttleMs = 200,
  onPress,
}: UseThrottleOptions<Args>) {
  const lastPressTimeRef = useRef<number>(0);

  const handlePress = useCallback(
    (...args: Args) => {
      if (!onPress) {
        return;
      }

      const now = Date.now();
      if (now - lastPressTimeRef.current < throttleMs) {
        return;
      }

      lastPressTimeRef.current = now;
      return onPress(...args);
    },
    [onPress, throttleMs],
  );

  return [onPress ? handlePress : undefined] as const;
}
