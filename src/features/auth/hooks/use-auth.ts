import { logout } from "@app/lifecycle/logout";
import { useAuthStore, type AuthTokens, type GoogleUser } from "@core/session";
import {
  getGoogleClientConfig,
  isTokenExpired,
  refreshGoogleAccessToken,
  saveStoredSession,
} from "@services/auth";
import { getDisplayNameFromEmail, getErrorMessage, isValidEmail } from "@utils/error";
import { useCallback, useMemo } from "react";

import { triggerGoogleOAuthPrompt } from "../components/google-oauth-bridge";

const DEV_SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

export const useAuth = () => {
  const state = useAuthStore((store) => store.authState);
  const isSigningIn = useAuthStore((store) => store.isSigningIn);
  const setAuthState = useAuthStore((store) => store.setAuthState);
  const setIsSigningIn = useAuthStore((store) => store.setIsSigningIn);
  const setAuthenticated = useAuthStore((store) => store.setAuthenticated);
  const markSessionExpired = useAuthStore((store) => store.markSessionExpired);

  const clientConfig = useMemo(() => getGoogleClientConfig(), []);
  const isConfigured = Boolean(clientConfig.activeClientId);

  const signInWithGoogle = useCallback(async () => {
    if (!isConfigured) {
      setAuthState({
        status: "unauthenticated",
        errorMessage:
          "Chưa cấu hình Google OAuth Client ID cho nền tảng này. Hãy thêm biến EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID / ANDROID / WEB vào file .env.",
      });
      return;
    }

    const trigger = triggerGoogleOAuthPrompt();
    if (!trigger) {
      setAuthState({
        status: "unauthenticated",
        errorMessage: "Đang khởi tạo đăng nhập Google, vui lòng thử lại sau giây lát.",
      });
      return;
    }

    try {
      setIsSigningIn(true);
      await trigger();
    } catch (error: unknown) {
      setIsSigningIn(false);
      setAuthState({
        status: "unauthenticated",
        errorMessage: getErrorMessage(error, "Không thể mở màn hình đăng nhập Google."),
      });
    }
  }, [isConfigured, setAuthState, setIsSigningIn]);

  const signInWithEmailDev = useCallback(
    async (rawEmail: string): Promise<{ ok: true } | { ok: false; message: string }> => {
      const normalizedEmail = rawEmail.trim().toLowerCase();
      if (!isValidEmail(normalizedEmail)) {
        return {
          ok: false,
          message: "Email không hợp lệ. Ví dụ: ten.ban@gmail.com",
        };
      }

      setIsSigningIn(true);
      try {
        const user: GoogleUser = {
          id: `dev-${normalizedEmail}`,
          email: normalizedEmail,
          name: getDisplayNameFromEmail(normalizedEmail),
        };
        const tokens: AuthTokens = {
          accessToken: `dev-mock-token-${Date.now()}`,
          refreshToken: null,
          expiresAt: Date.now() + DEV_SESSION_DURATION_MS,
          scope: "dev_email_simulator",
          tokenType: "Bearer",
        };

        await saveStoredSession({ mode: "dev_email", user, tokens });
        setAuthenticated(user, tokens, "dev_email");
        return { ok: true };
      } catch (error: unknown) {
        setIsSigningIn(false);
        return {
          ok: false,
          message: getErrorMessage(error, "Không thể tạo phiên đăng nhập dev."),
        };
      }
    },
    [setAuthenticated, setIsSigningIn],
  );

  const getValidAccessToken = useCallback(async (): Promise<string | null> => {
    const current = useAuthStore.getState().authState;
    if (current.status !== "authenticated") {
      return null;
    }

    if (current.mode === "dev_email") {
      return null;
    }

    if (!isTokenExpired(current.tokens)) {
      return current.tokens.accessToken;
    }

    if (!current.tokens.refreshToken || !clientConfig.activeClientId) {
      markSessionExpired("Access token đã hết hạn giữa chừng. Vui lòng bấm Đăng nhập lại.");
      return null;
    }

    try {
      const refreshed = await refreshGoogleAccessToken({
        clientId: clientConfig.activeClientId,
        refreshToken: current.tokens.refreshToken,
      });
      await saveStoredSession({
        mode: "google",
        user: current.user,
        tokens: refreshed,
      });
      setAuthenticated(current.user, refreshed, "google");
      return refreshed.accessToken;
    } catch {
      markSessionExpired("Access token đã hết hạn giữa chừng. Vui lòng bấm Đăng nhập lại.");
      return null;
    }
  }, [clientConfig.activeClientId, markSessionExpired, setAuthenticated]);

  return {
    state,
    isSigningIn,
    isConfigured,
    signInWithGoogle,
    signInWithEmailDev,
    signOut: logout,
    getValidAccessToken,
    markSessionExpired,
  };
};
