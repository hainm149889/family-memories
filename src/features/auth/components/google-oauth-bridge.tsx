import { useAuthStore, type AuthTokens } from "@core/session";
import {
  GOOGLE_OAUTH_SCOPES,
  fetchGoogleUserProfile,
  getGoogleClientConfig,
  saveStoredSession,
  type GoogleClientConfig,
} from "@services/auth";
import { getErrorMessage } from "@utils/error";
import * as AuthSession from "expo-auth-session";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useMemo } from "react";

WebBrowser.maybeCompleteAuthSession();

type PromptTrigger = (() => Promise<void>) | null;

let currentPromptTrigger: PromptTrigger = null;

export function triggerGoogleOAuthPrompt(): PromptTrigger {
  return currentPromptTrigger;
}

interface GoogleOAuthInnerProps {
  clientConfig: GoogleClientConfig;
  redirectUri: string;
}

const GoogleOAuthInner = ({ clientConfig, redirectUri }: GoogleOAuthInnerProps) => {
  const setAuthState = useAuthStore((state) => state.setAuthState);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const setIsSigningIn = useAuthStore((state) => state.setIsSigningIn);

  const [request, response, promptAsync] = Google.useAuthRequest({
    iosClientId: clientConfig.iosClientId,
    androidClientId: clientConfig.androidClientId,
    webClientId: clientConfig.webClientId,
    scopes: [...GOOGLE_OAUTH_SCOPES],
    redirectUri,
  });

  useEffect(() => {
    if (!request) {
      currentPromptTrigger = null;
      return;
    }

    currentPromptTrigger = async () => {
      await promptAsync();
    };

    return () => {
      currentPromptTrigger = null;
    };
  }, [promptAsync, request]);

  useEffect(() => {
    if (!response) {
      return;
    }

    if (response.type === "cancel" || response.type === "dismiss") {
      setIsSigningIn(false);
      return;
    }

    if (response.type === "error") {
      const message =
        response.error?.message || "Đăng nhập Google thất bại. Vui lòng thử lại.";
      setIsSigningIn(false);
      setAuthState({ status: "unauthenticated", errorMessage: message });
      return;
    }

    if (response.type === "success") {
      const auth = response.authentication;
      if (!auth?.accessToken) {
        setIsSigningIn(false);
        setAuthState({
          status: "unauthenticated",
          errorMessage: "Không nhận được access token từ Google.",
        });
        return;
      }

      const accessToken = auth.accessToken;
      const expiresInSeconds = auth.expiresIn ?? 3600;

      void (async () => {
        try {
          const user = await fetchGoogleUserProfile(accessToken);
          const tokens: AuthTokens = {
            accessToken,
            refreshToken: auth.refreshToken ?? null,
            expiresAt: Date.now() + expiresInSeconds * 1000,
            scope: auth.scope,
            tokenType: auth.tokenType ?? "Bearer",
          };
          await saveStoredSession({ mode: "google", user, tokens });
          setAuthenticated(user, tokens, "google");
        } catch (error: unknown) {
          setIsSigningIn(false);
          setAuthState({
            status: "unauthenticated",
            errorMessage: getErrorMessage(error, "Không thể hoàn tất đăng nhập Google."),
          });
        }
      })();
    }
  }, [response, setAuthState, setAuthenticated, setIsSigningIn]);

  return null;
};

/**
 * Only mounts Google.useAuthRequest when the platform-specific Client ID is configured,
 * because the hook throws synchronously during render if missing.
 */
export const GoogleOAuthBridge = () => {
  const clientConfig = useMemo(() => getGoogleClientConfig(), []);
  const isConfigured = Boolean(clientConfig.activeClientId);

  const redirectUri = useMemo(
    () =>
      AuthSession.makeRedirectUri({
        scheme: "familymemories",
      }),
    [],
  );

  if (!isConfigured) {
    return null;
  }

  return <GoogleOAuthInner clientConfig={clientConfig} redirectUri={redirectUri} />;
};
