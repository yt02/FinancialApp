import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const FALLBACK_PREFIX = "@financial-app-secure:";

let secureStoreUnavailable = Platform.OS === "web";
let warnedOnce = false;

function isNativeModuleError(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message || "";
  return (
    message.includes("getValueWithKeyAsync") ||
    message.includes("setValueWithKeyAsync") ||
    message.includes("deleteValueWithKeyAsync") ||
    message.includes("ExpoSecureStore") ||
    message.includes("ExponentSecureStore") ||
    message.includes("TurboModuleRegistry") ||
    message.includes("Native module") ||
    message.includes("is not a function")
  );
}

function markUnavailable(error: unknown) {
  secureStoreUnavailable = true;
  if (!warnedOnce) {
    warnedOnce = true;
    console.warn(
      "[secureStorage] expo-secure-store native module unavailable; falling back to AsyncStorage. " +
        "Rebuild the development client (expo prebuild + eas build / expo run:android) to restore secure storage.",
      error
    );
  }
}

export async function setSecureItem(key: string, value: string) {
  if (!secureStoreUnavailable) {
    try {
      await SecureStore.setItemAsync(key, value);
      return;
    } catch (error) {
      if (!isNativeModuleError(error)) {
        throw error;
      }
      markUnavailable(error);
    }
  }
  await AsyncStorage.setItem(FALLBACK_PREFIX + key, value);
}

export async function getSecureItem(key: string): Promise<string | null> {
  if (!secureStoreUnavailable) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      if (!isNativeModuleError(error)) {
        throw error;
      }
      markUnavailable(error);
    }
  }
  return AsyncStorage.getItem(FALLBACK_PREFIX + key);
}

export async function deleteSecureItem(key: string) {
  if (!secureStoreUnavailable) {
    try {
      await SecureStore.deleteItemAsync(key);
      return;
    } catch (error) {
      if (!isNativeModuleError(error)) {
        throw error;
      }
      markUnavailable(error);
    }
  }
  await AsyncStorage.removeItem(FALLBACK_PREFIX + key);
}

export function isSecureStoreAvailable() {
  return !secureStoreUnavailable;
}

