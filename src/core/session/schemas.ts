import { z } from "zod";

export const GoogleUserSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1),
  picture: z.string().url().optional(),
});

export const AuthModeSchema = z.enum(["google", "dev_email"]);

export const AuthTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1).nullable().optional(),
  expiresAt: z.number().int().positive(),
  scope: z.string().optional(),
  tokenType: z.string().default("Bearer"),
});

export const StoredSessionSchema = z.object({
  mode: AuthModeSchema.default("google"),
  tokens: AuthTokensSchema,
  user: GoogleUserSchema,
});

export const GoogleTokenRefreshResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  refresh_token: z.string().min(1).optional(),
  scope: z.string().optional(),
  token_type: z.string().optional(),
});
