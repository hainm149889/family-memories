import { create } from "zustand";

import type { AuthMode, AuthState, AuthTokens, GoogleUser } from "./types";

interface AuthStoreState {
  authState: AuthState;
  isSigningIn: boolean;
  setAuthState: (next: AuthState) => void;
  setIsSigningIn: (value: boolean) => void;
  setAuthenticated: (user: GoogleUser, tokens: AuthTokens, mode: AuthMode) => void;
  markSessionExpired: (reason: string) => void;
  resetAuth: () => void;
}

export const useAuthStore = create<AuthStoreState>()((set) => ({
  authState: { status: "restoring" },
  isSigningIn: false,
  setAuthState: (next) => set({ authState: next }),
  setIsSigningIn: (value) => set({ isSigningIn: value }),
  setAuthenticated: (user, tokens, mode) =>
    set({
      authState: { status: "authenticated", user, tokens, mode },
      isSigningIn: false,
    }),
  markSessionExpired: (reason) =>
    set((state) => {
      const current = state.authState;
      if (current.status === "authenticated" || current.status === "expired") {
        return {
          authState: {
            status: "expired",
            user: current.user,
            mode: current.mode,
            reason,
          },
        };
      }
      return {
        authState: {
          status: "unauthenticated",
          errorMessage: reason,
        },
      };
    }),
  resetAuth: () =>
    set({
      authState: { status: "unauthenticated" },
      isSigningIn: false,
    }),
}));
