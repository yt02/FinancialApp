import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Linking } from "react-native";
import { useShallow } from "zustand/react/shallow";

import { syncPendingDataToGoogleSheets, pullAndSyncFromGoogleSheets } from "../services/syncEngine";
import {
  connectGoogleAccount,
  disconnectGoogleAccount,
  getGoogleAuthErrorMessage,
  getGoogleAuthSetupSummary,
  restoreGoogleAuthState
} from "../services/googleAuth";
import { searchExistingSpreadsheets, DriveSpreadsheetInfo } from "../services/googleSheets";
import { useFinanceStore } from "../store/useFinanceStore";
import { SyncRunMode } from "../types/finance";

export type GoogleSyncState = {
  /** Email of the connected Google account, or null when disconnected. */
  googleAccountEmail: string | null;
  /** Ephemeral notice shown after a sync completes (success / partial / noop). */
  syncNotice: string | null;
  /** Whether a Google auth or sync operation is in progress. */
  syncInProgress: boolean;
  /** Whether Google account is connected. */
  googleConnected: boolean;
  /** Last sync error message, if any. */
  lastSyncError: string | null;
  /** Spreadsheet URL for the "Open sheet" action. */
  spreadsheetUrl: string | undefined;
  /** Timestamp of the last successful sync. */
  lastSyncAt: string | undefined;
  /** Status of the last sync run. */
  lastSyncStatus: string | undefined;
  /** Mode of the last sync run. */
  lastSyncMode: SyncRunMode | undefined;
  /** Counts of synced / pending / failed records. */
  syncCounts: {
    syncedTransactions: number;
    syncedBudgets: number;
    pendingTransactions: number;
    pendingBudgets: number;
    failedTransactions: number;
    failedBudgets: number;
  };
  /** Last 5 sync history entries. */
  recentSyncHistory: ReturnType<typeof useFinanceStore.getState>["syncState"]["syncHistory"];
  /** Static setup summary (env var presence, native sign-in support, etc.). */
  googleAuthSetup: ReturnType<typeof getGoogleAuthSetupSummary>;
  connectGoogle: () => Promise<void>;
  disconnectGoogle: () => Promise<void>;
  runSync: (mode: SyncRunMode) => Promise<void>;
  openSpreadsheet: () => Promise<void>;
  matchingSheets: DriveSpreadsheetInfo[];
  showRestoreModal: boolean;
  restoreFromSheet: (spreadsheetId: string) => Promise<void>;
  skipRestoreAndCreateNew: () => Promise<void>;
  closeRestoreModal: () => void;
};

/**
 * Self-contained hook that manages all Google Auth and sync UI state.
 *
 * Local state:
 *   - googleAccountEmail  — displayed email, reset on disconnect
 *   - syncNotice          — ephemeral result message after a sync run
 *   - syncInProgress      — local in-progress flag driving button disabled states
 *   - googleConnected     — reflects connection status
 *   - lastSyncError       — last auth/sync error message
 *
 * Write-through to Zustand:
 *   - googleConnected and syncInProgress are mirrored into the store so that
 *     useAutoSync (which reads from the store) still gates correctly.
 *
 * Derived from the Zustand store (read-only via useShallow):
 *   - spreadsheetUrl, lastSyncAt, lastSyncStatus, lastSyncMode, syncHistory
 *   - syncCounts (synced / pending / failed records)
 */
export function useGoogleSync(): GoogleSyncState {
  // useShallow prevents re-renders when the selected values haven't changed,
  // even though we're selecting multiple fields into an object.
  const { transactions, budgets, syncState, setSyncState } = useFinanceStore(
    useShallow((s) => ({
      transactions: s.transactions,
      budgets: s.budgets,
      syncState: s.syncState,
      setSyncState: s.setSyncState
    }))
  );

  const [googleAccountEmail, setGoogleAccountEmail] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncInProgress, setSyncInProgress] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [matchingSheets, setMatchingSheets] = useState<DriveSpreadsheetInfo[]>([]);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [pendingAccessToken, setPendingAccessToken] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const googleAuthSetup = getGoogleAuthSetupSummary();
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Helper that keeps both local state and the Zustand store in sync so that
  // useAutoSync (which reads from the store) gates on the correct values.
  // setSyncState from Zustand is always stable so these callbacks never change.
  const setConnected = useCallback(
    (connected: boolean) => {
      setGoogleConnected(connected);
      setSyncState({ googleConnected: connected });
    },
    [setSyncState]
  );

  const setInProgress = useCallback(
    (inProgress: boolean) => {
      setSyncInProgress(inProgress);
      setSyncState({ syncInProgress: inProgress });
    },
    [setSyncState]
  );

  // Restore auth state on mount — runs exactly once.
  useEffect(() => {
    restoreGoogleAuthState()
      .then((authState) => {
        if (!isMounted.current) return;
        setGoogleAccountEmail(authState?.userEmail ?? null);
        // Use raw setters here (not setConnected/setInProgress) to avoid
        // writing back to the store during the initial restore, which would
        // trigger a store update → re-render before the component is stable.
        setGoogleConnected(Boolean(authState?.accessToken));
        setLastSyncError(null);
        setSyncInProgress(false);
      })
      .catch((error: unknown) => {
        if (!isMounted.current) return;
        setGoogleAccountEmail(null);
        setGoogleConnected(false);
        setLastSyncError(getGoogleAuthErrorMessage(error));
        setSyncInProgress(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — restore runs once on mount only

  const connectGoogle = useCallback(async () => {
    if (!googleAuthSetup.configured) {
      Alert.alert(
        "Missing Google client ID",
        "Add EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID to your .env file, then restart Metro and rebuild the development app."
      );
      return;
    }
    if (!googleAuthSetup.supportsNativeGoogleSignIn) {
      Alert.alert(
        "Native sign-in unavailable",
        "Google Sign-In in this project is configured for Android and iOS development builds, not the web preview."
      );
      return;
    }

    setSyncNotice(null);
    setInProgress(true);
    setLastSyncError(null);

    try {
      const result = await connectGoogleAccount();
      if (!isMounted.current) return;

      if (result.type === "cancelled") {
        setLastSyncError("Google sign-in was cancelled.");
        setInProgress(false);
        return;
      }

      const accessToken = result.authState.accessToken;
      const email = result.authState.userEmail;

      const sheets = await searchExistingSpreadsheets(accessToken);
      if (!isMounted.current) return;

      if (sheets.length > 0) {
        setMatchingSheets(sheets);
        setPendingAccessToken(accessToken);
        setPendingEmail(email);
        setShowRestoreModal(true);
      } else {
        setGoogleAccountEmail(email);
        setConnected(true);
        setInProgress(false);
      }
    } catch (error: unknown) {
      if (!isMounted.current) return;
      setGoogleAccountEmail(null);
      setConnected(false);
      setLastSyncError(getGoogleAuthErrorMessage(error));
      setInProgress(false);
    }
  }, [googleAuthSetup.configured, googleAuthSetup.supportsNativeGoogleSignIn, setConnected, setInProgress]);

  const disconnectGoogle = useCallback(async () => {
    setSyncNotice(null);
    setInProgress(true);
    setLastSyncError(null);

    try {
      await disconnectGoogleAccount();
      if (!isMounted.current) return;

      useFinanceStore.getState().setSyncState({
        googleConnected: false,
        spreadsheetId: undefined,
        spreadsheetUrl: undefined,
        lastSyncAt: undefined,
        lastSyncError: undefined,
        lastSyncMode: undefined,
        lastSyncStatus: undefined,
        syncHistory: []
      });

      setGoogleAccountEmail(null);
      setConnected(false);
      setInProgress(false);
    } catch (error: unknown) {
      if (!isMounted.current) return;
      setLastSyncError(getGoogleAuthErrorMessage(error));
      setInProgress(false);
    }
  }, [setConnected, setInProgress]);

  const restoreFromSheet = useCallback(async (spreadsheetId: string) => {
    if (!pendingAccessToken || !pendingEmail) return;

    setInProgress(true);
    setShowRestoreModal(false);

    try {
      const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
      
      // Update local store
      useFinanceStore.getState().setSyncState({
        spreadsheetId,
        spreadsheetUrl: url
      });

      // Pull data from Sheets
      await pullAndSyncFromGoogleSheets(pendingAccessToken, spreadsheetId);

      setGoogleAccountEmail(pendingEmail);
      setConnected(true);
      setSyncNotice("Connected! Restored data from existing Google Sheet.");
    } catch (err: unknown) {
      setLastSyncError(`Failed to restore data: ${getGoogleAuthErrorMessage(err)}`);
      setConnected(false);
      setGoogleAccountEmail(null);
      useFinanceStore.getState().setSyncState({
        spreadsheetId: undefined,
        spreadsheetUrl: undefined
      });
    } finally {
      setInProgress(false);
      setPendingAccessToken(null);
      setPendingEmail(null);
      setMatchingSheets([]);
    }
  }, [pendingAccessToken, pendingEmail, setConnected, setInProgress]);

  const skipRestoreAndCreateNew = useCallback(async () => {
    if (!pendingEmail) return;

    setShowRestoreModal(false);
    setGoogleAccountEmail(pendingEmail);
    setConnected(true);
    setInProgress(false);
    setPendingAccessToken(null);
    setPendingEmail(null);
    setMatchingSheets([]);
  }, [pendingEmail, setConnected, setInProgress]);

  const closeRestoreModal = useCallback(() => {
    setShowRestoreModal(false);
    setInProgress(false);
    setPendingAccessToken(null);
    setPendingEmail(null);
    setMatchingSheets([]);
    disconnectGoogle();
  }, [disconnectGoogle, setInProgress]);

  const runSync = useCallback(async (mode: SyncRunMode) => {
    if (!googleConnected) {
      Alert.alert("Google not connected", "Connect your Google account before syncing.");
      return;
    }

    setSyncNotice(null);

    try {
      const summary = await syncPendingDataToGoogleSheets(mode);
      if (!isMounted.current) return;

      const deletedTx = summary.transactionsDeleted ?? 0;
      const deletedBgt = summary.budgetsDeleted ?? 0;
      const deletionSuffix =
        deletedTx > 0 || deletedBgt > 0
          ? ` Removed ${deletedTx} tx · ${deletedBgt} budget rows from sheet.`
          : "";

      if (summary.status === "failed") {
        setSyncNotice(summary.message ?? "Sync failed.");
        return;
      }
      if (summary.status === "partial") {
        setSyncNotice(
          `Partial sync. Uploaded ${summary.transactionsExported}/${summary.transactionsAttempted} tx · ${summary.budgetsExported}/${summary.budgetsAttempted} budgets.${deletionSuffix}`
        );
        return;
      }
      if (summary.status === "noop") {
        setSyncNotice("Everything is up to date — no changes to sync.");
        return;
      }
      // success
      const uploadPart =
        summary.transactionsExported > 0 || summary.budgetsExported > 0
          ? `Uploaded ${summary.transactionsExported} tx · ${summary.budgetsExported} budgets.`
          : "";
      setSyncNotice(
        [uploadPart, deletionSuffix.trim()].filter(Boolean).join(" ") || "Sync complete."
      );
    } catch (error: unknown) {
      if (!isMounted.current) return;
      setSyncNotice(getGoogleAuthErrorMessage(error));
    }
  }, [googleConnected]);

  const openSpreadsheet = useCallback(async () => {
    const url = syncState.spreadsheetUrl;
    if (!url) return;
    try {
      await Linking.openURL(url);
    } catch (error: unknown) {
      Alert.alert("Could not open sheet", getGoogleAuthErrorMessage(error));
    }
  }, [syncState.spreadsheetUrl]);

  const syncCounts = useMemo(() => ({
    syncedTransactions: transactions.filter((t) => t.syncStatus === "synced").length,
    syncedBudgets: budgets.filter((b) => b.syncStatus === "synced").length,
    pendingTransactions: transactions.filter((t) => t.syncStatus === "pending").length,
    pendingBudgets: budgets.filter((b) => b.syncStatus === "pending").length,
    failedTransactions: transactions.filter((t) => t.syncStatus === "failed").length,
    failedBudgets: budgets.filter((b) => b.syncStatus === "failed").length
  }), [transactions, budgets]);

  const recentSyncHistory = useMemo(
    () => syncState.syncHistory.slice(0, 5),
    [syncState.syncHistory]
  );

  return {
    googleAccountEmail,
    syncNotice,
    syncInProgress,
    googleConnected,
    lastSyncError,
    spreadsheetUrl: syncState.spreadsheetUrl,
    lastSyncAt: syncState.lastSyncAt,
    lastSyncStatus: syncState.lastSyncStatus,
    lastSyncMode: syncState.lastSyncMode,
    syncCounts,
    recentSyncHistory,
    googleAuthSetup,
    connectGoogle,
    disconnectGoogle,
    runSync,
    openSpreadsheet,
    matchingSheets,
    showRestoreModal,
    restoreFromSheet,
    skipRestoreAndCreateNew,
    closeRestoreModal
  };
}
