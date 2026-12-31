import { Platform } from "react-native";

export const GOOGLE_OAUTH_SCOPES: readonly string[] = [
  "openid",
  "profile",
  "email",
  "https://www.googleapis.com/auth/drive",
];

export const GOOGLE_USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v2/userinfo";
export const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
export const GOOGLE_REVOKE_ENDPOINT = "https://oauth2.googleapis.com/revoke";

export const TOKEN_EXPIRY_BUFFER_MS = 60_000;

export interface GoogleClientConfig {
  iosClientId?: string;
  androidClientId?: string;
  webClientId?: string;
  activeClientId?: string;
}

export function getGoogleClientConfig(): GoogleClientConfig {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || undefined;
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || undefined;
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || undefined;

  let activeClientId: string | undefined;
  if (Platform.OS === "ios") {
    activeClientId = iosClientId;
  } else if (Platform.OS === "android") {
    activeClientId = androidClientId;
  } else {
    activeClientId = webClientId;
  }

  return {
    iosClientId,
    androidClientId,
    webClientId,
    activeClientId,
  };
}
