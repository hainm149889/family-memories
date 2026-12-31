import { Pressable } from "@components/pressable";
import { LoadingModalService, useLoadingOverlayStore } from "@utils/loading-modal-service";
import { useEffect } from "react";
import { ActivityIndicator, BackHandler, Modal, Platform, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn, ZoomOut } from "react-native-reanimated";
import { FullWindowOverlay } from "react-native-screens";

const OverlayContent = () => {
  const mode = useLoadingOverlayStore((state) => state.mode);
  const title = useLoadingOverlayStore((state) => state.title);
  const subtitle = useLoadingOverlayStore((state) => state.subtitle);
  const errorMessage = useLoadingOverlayStore((state) => state.errorMessage);
  const dismissable = useLoadingOverlayStore((state) => state.dismissable);
  const onDismiss = useLoadingOverlayStore((state) => state.onDismiss);

  const handleClose = () => {
    LoadingModalService.hide();
    onDismiss?.();
  };

  return (
    <Animated.View
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(150)}
      className="flex-1 items-center justify-center bg-black/45 px-6"
    >
      <Animated.View
        entering={ZoomIn.duration(180)}
        exiting={ZoomOut.duration(150)}
        className="w-full max-w-xs items-center gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900"
      >
        {mode === "loading" ? (
          <>
            <ActivityIndicator size="large" color="#2563eb" />
            {title ? (
              <Text className="text-center text-base font-semibold text-slate-900 dark:text-slate-50">
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text className="text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
                {subtitle}
              </Text>
            ) : null}
          </>
        ) : (
          <>
            <View className="h-11 w-11 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-950/60">
              <Text className="text-lg font-bold text-rose-600 dark:text-rose-400">
                !
              </Text>
            </View>
            <Text className="text-center text-base font-semibold text-slate-900 dark:text-slate-50">
              {title ?? "Đã xảy ra lỗi"}
            </Text>
            {errorMessage ? (
              <Text className="text-center text-xs leading-5 text-slate-600 dark:text-slate-300">
                {errorMessage}
              </Text>
            ) : null}
            {dismissable ? (
              <Pressable
                accessibilityRole="button"
                onPress={handleClose}
                className="mt-1 h-10 w-full items-center justify-center rounded-xl bg-blue-600 px-4 active:bg-blue-700"
              >
                <Text className="text-sm font-semibold text-white">Đóng</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </Animated.View>
    </Animated.View>
  );
};

export const LoadingOverlay = () => {
  const visible = useLoadingOverlayStore((state) => state.visible);
  const dismissable = useLoadingOverlayStore((state) => state.dismissable);
  const onDismiss = useLoadingOverlayStore((state) => state.onDismiss);

  useEffect(() => {
    if (!visible || Platform.OS !== "android") {
      return;
    }

    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (dismissable) {
        LoadingModalService.hide();
        onDismiss?.();
      }
      return true;
    });

    return () => {
      sub.remove();
    };
  }, [dismissable, onDismiss, visible]);

  if (!visible) {
    return null;
  }

  if (Platform.OS === "ios") {
    return (
      <FullWindowOverlay>
        <View style={{ flex: 1 }}>
          <OverlayContent />
        </View>
      </FullWindowOverlay>
    );
  }

  return (
    <Modal transparent visible statusBarTranslucent animationType="none">
      <OverlayContent />
    </Modal>
  );
};

LoadingOverlay.displayName = "LoadingOverlay";
