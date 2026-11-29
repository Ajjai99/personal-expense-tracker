import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Persists the refresh token between app launches.
 *
 * - iOS/Android: Expo SecureStore (Keychain / Android Keystore), encrypted at rest.
 * - Web (dev only): SecureStore isn't available, so localStorage is used.
 *
 * Only the long-lived refresh token is stored. The short-lived access token
 * stays in memory and is re-issued on launch.
 */

const REFRESH_TOKEN_KEY = "auth.refreshToken";

export async function getRefreshToken(): Promise<string | null> {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(REFRESH_TOKEN_KEY) ?? null;
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function saveRefreshToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(REFRESH_TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, {
    // Readable only while the device is unlocked, and never restored to another device.
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearRefreshToken(): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(REFRESH_TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}
