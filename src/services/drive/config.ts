import AsyncStorage from "@react-native-async-storage/async-storage";

import { RootFolderConfigSchema } from "./schemas";
import type { RootFolderConfig, SubfolderName } from "./types";

export const DRIVE_API_BASE_URL = "https://www.googleapis.com/drive/v3";

export const SUBFOLDER_NAMES: readonly SubfolderName[] = ["images", "videos", "audio"];

export const DRIVE_RETRY_MAX_ATTEMPTS = 3;
export const DRIVE_RETRY_BASE_DELAY_MS = 500;

const ROOT_FOLDER_CONFIG_KEY = "family_memories_root_folder_config_v1";

export function getDefaultRootFolderId(): string {
  return process.env.EXPO_PUBLIC_DEFAULT_ROOT_FOLDER_ID?.trim() ?? "";
}

export async function saveRootFolderConfig(config: RootFolderConfig): Promise<void> {
  await AsyncStorage.setItem(ROOT_FOLDER_CONFIG_KEY, JSON.stringify(config));
}

export async function loadRootFolderConfig(): Promise<RootFolderConfig | null> {
  try {
    const raw = await AsyncStorage.getItem(ROOT_FOLDER_CONFIG_KEY);
    if (!raw) {
      return null;
    }

    const parsedJson: unknown = JSON.parse(raw);
    const result = RootFolderConfigSchema.safeParse(parsedJson);
    if (!result.success) {
      await AsyncStorage.removeItem(ROOT_FOLDER_CONFIG_KEY);
      return null;
    }

    return result.data;
  } catch {
    return null;
  }
}

export async function clearRootFolderConfig(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ROOT_FOLDER_CONFIG_KEY);
  } catch {
    // Ignore storage cleanup error
  }
}
