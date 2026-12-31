import { useAppStore } from "@app/store";
import { useAuthStore } from "@core/session";
import {
  getGoogleClientConfig,
  isTokenExpired,
  loadStoredSession,
  refreshGoogleAccessToken,
  saveStoredSession,
} from "@services/auth";
import { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";

export const Splash = () => {
  const setAuthState = useAuthStore((state) => state.setAuthState);
  const setSplashMounted = useAppStore((state) => state.setSplashMounted);

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const stored = await loadStoredSession();
        if (!isMounted) {
          return;
        }

        if (!stored) {
          setAuthState({ status: "unauthenticated" });
          return;
        }

        if (!isTokenExpired(stored.tokens)) {
          setAuthState({
            status: "authenticated",
            user: stored.user,
            tokens: stored.tokens,
            mode: stored.mode,
          });
          return;
        }

        if (stored.mode === "dev_email") {
          setAuthState({
            status: "expired",
            user: stored.user,
            mode: stored.mode,
            reason: "Phiên đăng nhập dev (email giả lập) đã hết hạn. Vui lòng đăng nhập lại.",
          });
          return;
        }

        const { activeClientId } = getGoogleClientConfig();
        if (!stored.tokens.refreshToken || !activeClientId) {
          setAuthState({
            status: "expired",
            user: stored.user,
            mode: stored.mode,
            reason: "Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.",
          });
          return;
        }

        try {
          const refreshed = await refreshGoogleAccessToken({
            clientId: activeClientId,
            refreshToken: stored.tokens.refreshToken,
          });
          await saveStoredSession({
            mode: "google",
            user: stored.user,
            tokens: refreshed,
          });
          if (!isMounted) {
            return;
          }
          setAuthState({
            status: "authenticated",
            user: stored.user,
            tokens: refreshed,
            mode: "google",
          });
        } catch {
          if (!isMounted) {
            return;
          }
          setAuthState({
            status: "expired",
            user: stored.user,
            mode: stored.mode,
            reason: "Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.",
          });
        }
      } finally {
        if (isMounted) {
          setSplashMounted(true);
        }
      }
    };

    void restoreSession();

    return () => {
      isMounted = false;
    };
  }, [setAuthState, setSplashMounted]);

  return (
    <View className="flex-1 items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
      <View className="mb-5 h-16 w-16 items-center justify-center rounded-3xl bg-blue-600">
        <Text className="text-2xl font-bold text-white">FM</Text>
      </View>
      <ActivityIndicator size="large" color="#2563eb" />
      <Text className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-300">
        Đang khôi phục phiên đăng nhập Family Memories...
      </Text>
    </View>
  );
};
