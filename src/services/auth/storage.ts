import { StoredSessionSchema, type StoredSession } from "@core/session";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const SESSION_STORAGE_KEY = "family_memories_auth_session_v1";

async function writeRaw(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function readRaw(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteRaw(key: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveStoredSession(session: StoredSession): Promise<void> {
  await writeRaw(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export async function loadStoredSession(): Promise<StoredSession | null> {
  try {
    const raw = await readRaw(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsedJson: unknown = JSON.parse(raw);
    const result = StoredSessionSchema.safeParse(parsedJson);
    if (!result.success) {
      await deleteRaw(SESSION_STORAGE_KEY);
      return null;
    }

    return result.data;
  } catch {
    return null;
  }
}

export async function clearStoredSession(): Promise<void> {
  try {
    await deleteRaw(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup errors on sign-out
  }
}
