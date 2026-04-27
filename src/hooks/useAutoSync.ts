import { useEffect, useMemo, useRef } from "react";

import { syncPendingDataToGoogleSheets } from "../services/syncEngine";
import { useFinanceStore } from "../store/useFinanceStore";

const AUTO_SYNC_DEBOUNCE_MS = 2400;

export function useAutoSync() {
  const { syncState, transactions, budgets } = useFinanceStore();
  const lastHandledMutationRef = useRef<string | undefined>(undefined);

  // Memoised so the .filter() passes run only when the arrays actually change,
  // not on every store update that touches unrelated fields.
  const totalPendingCount = useMemo(
    () =>
      transactions.filter((t) => t.syncStatus === "pending").length +
      budgets.filter((b) => b.syncStatus === "pending").length,
    [transactions, budgets]
  );

  useEffect(() => {
    if (!syncState.googleConnected || syncState.syncInProgress) {
      return;
    }

    const mutationAt = syncState.lastLocalMutationAt;
    if (!mutationAt || mutationAt === lastHandledMutationRef.current) {
      return;
    }

    if (totalPendingCount === 0) {
      lastHandledMutationRef.current = mutationAt;
      return;
    }

    const timeout = setTimeout(() => {
      lastHandledMutationRef.current = mutationAt;
      syncPendingDataToGoogleSheets("all_unsynced").catch(() => {
        // Sync engine already records lastSyncError and history; no extra action needed here.
      });
    }, AUTO_SYNC_DEBOUNCE_MS);

    return () => clearTimeout(timeout);
  }, [
    syncState.googleConnected,
    syncState.lastLocalMutationAt,
    syncState.syncInProgress,
    totalPendingCount
  ]);
}
