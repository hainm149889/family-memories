import {
  GoogleTokenRefreshResponseSchema,
  GoogleUserSchema,
  type AuthTokens,
  type GoogleUser,
} from "@core/session";

import {
  GOOGLE_REVOKE_ENDPOINT,
  GOOGLE_TOKEN_ENDPOINT,
  GOOGLE_USERINFO_ENDPOINT,
  TOKEN_EXPIRY_BUFFER_MS,
} from "./config";

export function isTokenExpired(tokens: AuthTokens): boolean {
  return Date.now() >= tokens.expiresAt - TOKEN_EXPIRY_BUFFER_MS;
}

export async function fetchGoogleUserProfile(accessToken: string): Promise<GoogleUser> {
  const response = await fetch(GOOGLE_USERINFO_ENDPOINT, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Không thể tải thông tin tài khoản Google (HTTP ${response.status}).`);
  }

  const json: unknown = await response.json();
  const parsed = GoogleUserSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error("Dữ liệu tài khoản Google không đúng định dạng mong đợi.");
  }

  return parsed.data;
}

export async function refreshGoogleAccessToken(params: {
  clientId: string;
  refreshToken: string;
}): Promise<AuthTokens> {
  const body = new URLSearchParams({
    client_id: params.clientId,
    grant_type: "refresh_token",
    refresh_token: params.refreshToken,
  });

  const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error("Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại.");
  }

  const json: unknown = await response.json();
  const parsed = GoogleTokenRefreshResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error("Phản hồi làm mới token từ Google không hợp lệ.");
  }

  return {
    accessToken: parsed.data.access_token,
    refreshToken: parsed.data.refresh_token ?? params.refreshToken,
    expiresAt: Date.now() + parsed.data.expires_in * 1000,
    scope: parsed.data.scope,
    tokenType: parsed.data.token_type ?? "Bearer",
  };
}

export async function revokeGoogleToken(accessToken: string): Promise<void> {
  try {
    const body = new URLSearchParams({ token: accessToken });
    await fetch(GOOGLE_REVOKE_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });
  } catch {
    // Non-fatal: local session is still cleared
  }
}
