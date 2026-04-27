import { useEffect, useState } from "react";
import { Platform } from "react-native";

/**
 * Lightweight offline/online detection hook.
 *
 * On web it relies on the browser's `navigator.onLine` flag and the
 * `online`/`offline` window events — no extra packages required.
 *
 * On native (iOS/Android) it falls back to an optimistic `true` unless
 * @react-native-community/netinfo is added to the project. In that case,
 * replace the stub below with the real hook:
 *
 *   import NetInfo from "@react-native-community/netinfo";
 *   NetInfo.addEventListener(state => setIsOnline(state.isConnected ?? true));
 *
 * The fallback (`true`) means sync/AI calls will still try on native — the
 * services already handle network errors gracefully, so this degrades well.
 */
export function useNetworkStatus(): { isOnline: boolean } {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (Platform.OS === "web" && typeof navigator !== "undefined") {
      return navigator.onLine;
    }
    return true; // optimistic default for native
  });

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") {
      // Native: no event-based API without @react-native-community/netinfo.
      // Replace this with a real NetInfo subscription when the package is available.
      return;
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline };
}
