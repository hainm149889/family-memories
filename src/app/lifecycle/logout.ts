import { useAuthStore } from "@core/session";
import { clearMemoriesFeedCache } from "@features/memories";
import { clearAllMediaCaches } from "@features/player";
import { useUploadStore } from "@features/uploads";
import { clearStoredSession, revokeGoogleToken } from "@services/auth";
import { queryClient } from "@services/query";
import { LoadingModalService } from "@utils/loading-modal-service";

let logoutPromise: Promise<void> | null = null;

const performLogout = async (): Promise<void> => {
  LoadingModalService.hide();
  const current = useAuthStore.getState().authState;

  // 1. Clear all TanStack Query cache
  queryClient.clear();

  // 2. Revoke real Google OAuth token when signed in via Google
  if (current.status === "authenticated" && current.mode === "google") {
    await revokeGoogleToken(current.tokens.accessToken);
  }

  // 3. Stop playback, clear stored session, upload queue, and local caches
  await clearAllMediaCaches();
  useUploadStore.getState().clearAll();
  await clearMemoriesFeedCache();
  await clearStoredSession();

  // 4. Reset auth Zustand store (switches RootStack from Auth -> Unauth)
  useAuthStore.getState().resetAuth();
};

/**
 * Single-flight logout: prevents overlapping logout calls from racing.
 */
export const logout = async (): Promise<void> => {
  if (logoutPromise) {
    return logoutPromise;
  }

  logoutPromise = performLogout().finally(() => {
    logoutPromise = null;
  });

  return logoutPromise;
};
