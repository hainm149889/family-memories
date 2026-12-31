import type { z } from "zod";

import type {
  AuthModeSchema,
  AuthTokensSchema,
  GoogleUserSchema,
  StoredSessionSchema,
} from "./schemas";

export type AuthMode = z.infer<typeof AuthModeSchema>;
export type GoogleUser = z.infer<typeof GoogleUserSchema>;
export type AuthTokens = z.infer<typeof AuthTokensSchema>;
export type StoredSession = z.infer<typeof StoredSessionSchema>;

export type AuthState =
  | { status: "restoring" }
  | { status: "unauthenticated"; errorMessage?: string }
  | { status: "expired"; user: GoogleUser; mode: AuthMode; reason: string }
  | { status: "authenticated"; user: GoogleUser; tokens: AuthTokens; mode: AuthMode };
