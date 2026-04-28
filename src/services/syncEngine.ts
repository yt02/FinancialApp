import {
  Budget,
  SyncHistoryEntry,
  SyncRunMode,
  SyncRunStatus,
  Transaction
} from "../types/finance";
import {
  appendBudgets,
  appendSyncLogRow,
  appendTransactions,
  createSpreadsheet,
  ensureSpreadsheetStructure,
  reconcileSheetDeletions,
  writeSummarySheet
} from "./googleSheets";
import { getGoogleAuthErrorMessage, restoreGoogleAuthState } from "./googleAuth";
import { useFinanceStore } from "../store/useFinanceStore";

const MAX_SYNC_HISTORY_ENTRIES = 20;

export type SyncSummary = {
  mode: SyncRunMode;
  status: SyncRunStatus;
  startedAt: string;
  finishedAt: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  transactionsAttempted: number;
  budgetsAttempted: number;
  transactionsExported: number;
  budgetsExported: number;
  /** Number of stale rows removed from the Transactions sheet (locally deleted records) */
  transactionsDeleted: number;
  /** Number of stale rows removed from the Budgets sheet (locally deleted records) */
  budgetsDeleted: number;
  message?: string;
};

function createHistoryId() {
  return `sync-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toSyncHistoryEntry(summary: SyncSummary): SyncHistoryEntry {
  return {
    id: createHistoryId(),
    mode: summary.mode,
    status: summary.status,
    startedAt: summary.startedAt,
    finishedAt: summary.finishedAt,
    transactionsAttempted: summary.transactionsAttempted,
    budgetsAttempted: summary.budgetsAttempted,
    transactionsExported: summary.transactionsExported,
    budgetsExported: summary.budgetsExported,
    transactionsDeleted: summary.transactionsDeleted,
    budgetsDeleted: summary.budgetsDeleted,
    message: summary.message
  };
}

function appendSyncHistory(summary: SyncSummary) {
  const store = useFinanceStore.getState();
  const existingHistory = store.syncState.syncHistory ?? [];
  store.setSyncState({
    syncHistory: [toSyncHistoryEntry(summary), ...existingHistory].slice(0, MAX_SYNC_HISTORY_ENTRIES)
  });
}

function getTransactionsForMode(transactions: Transaction[], mode: SyncRunMode) {
  if (mode === "failed_only") {
    return transactions.filter((transaction) => transaction.syncStatus === "failed");
  }

  return transactions.filter((transaction) => transaction.syncStatus !== "synced");
}

function getBudgetsForMode(budgets: Budget[], mode: SyncRunMode) {
  if (mode === "failed_only") {
    return budgets.filter((budget) => budget.syncStatus === "failed");
  }

  return budgets.filter((budget) => budget.syncStatus !== "synced");
}

async function resolveSpreadsheet() {
  const financeState = useFinanceStore.getState();
  const authState = await restoreGoogleAuthState();

  if (!authState?.accessToken) {
    throw new Error("Google access token is missing. Connect Google again and retry sync.");
  }

  if (financeState.syncState.spreadsheetId) {
    const existingSheet = await ensureSpreadsheetStructure(
      authState.accessToken,
      financeState.syncState.spreadsheetId
    );

    return {
      accessToken: authState.accessToken,
      spreadsheetId: existingSheet.spreadsheetId,
      spreadsheetUrl: existingSheet.spreadsheetUrl ?? financeState.syncState.spreadsheetUrl
    };
  }

  const created = await createSpreadsheet(authState.accessToken);
  const ensured = await ensureSpreadsheetStructure(authState.accessToken, created.spreadsheetId);

  return {
    accessToken: authState.accessToken,
    spreadsheetId: ensured.spreadsheetId,
    spreadsheetUrl: ensured.spreadsheetUrl ?? created.spreadsheetUrl
  };
}

export async function syncPendingDataToGoogleSheets(
  mode: SyncRunMode = "all_unsynced"
): Promise<SyncSummary> {
  const store = useFinanceStore.getState();
  const candidatesTransactions = getTransactionsForMode(store.transactions, mode);
  const candidatesBudgets = getBudgetsForMode(store.budgets, mode);
  const transactionIds = candidatesTransactions.map((transaction) => transaction.id);
  const budgetIds = candidatesBudgets.map((budget) => budget.id);
  const startedAt = new Date().toISOString();

  // ── Snapshot local IDs before any mutations (used for deletion reconciliation)
  const localTransactionIds = new Set(store.transactions.map((t) => t.id));
  const localBudgetIds = new Set(store.budgets.map((b) => b.id));

  store.setSyncState({
    syncInProgress: true,
    lastSyncError: undefined,
    lastSyncMode: mode
  });

  let spreadsheetId: string | undefined;
  let spreadsheetUrl: string | undefined;
  let transactionsExported = 0;
  let budgetsExported = 0;
  let transactionsDeleted = 0;
  let budgetsDeleted = 0;
  const errors: string[] = [];

  // Whether there are any new / updated records to push this run.
  // Even when this is false we still run deletion reconciliation — the user may
  // have only deleted records since the last sync.
  const hasNothingToUpload = !transactionIds.length && !budgetIds.length;


  try {
    const spreadsheet = await resolveSpreadsheet();
    spreadsheetId = spreadsheet.spreadsheetId;
    spreadsheetUrl = spreadsheet.spreadsheetUrl;

    if (transactionIds.length) {
      try {
        await appendTransactions(
          spreadsheet.accessToken,
          spreadsheet.spreadsheetId,
          candidatesTransactions,
          startedAt
        );
        store.markTransactionsSynced(transactionIds, startedAt);
        transactionsExported = transactionIds.length;
      } catch (error: unknown) {
        store.markTransactionsFailed(transactionIds);
        errors.push(getGoogleAuthErrorMessage(error));
      }
    }

    if (budgetIds.length) {
      try {
        await appendBudgets(spreadsheet.accessToken, spreadsheet.spreadsheetId, candidatesBudgets, startedAt);
        store.markBudgetsSynced(budgetIds, startedAt);
        budgetsExported = budgetIds.length;
      } catch (error: unknown) {
        store.markBudgetsFailed(budgetIds);
        errors.push(getGoogleAuthErrorMessage(error));
      }
    }

    // ── Deletion reconciliation ────────────────────────────────────────────────
    // Always runs — even when hasNothingToUpload is true. The user may have
    // only deleted records since the last sync with no other changes pending.
    // Errors here are non-fatal: logged but don't flip the run status to failed.
    try {
      transactionsDeleted = await reconcileSheetDeletions(
        spreadsheet.accessToken,
        spreadsheet.spreadsheetId,
        "Transactions",
        localTransactionIds
      );
    } catch (error: unknown) {
      errors.push(`Deletion reconciliation (Transactions): ${getGoogleAuthErrorMessage(error)}`);
    }

    try {
      budgetsDeleted = await reconcileSheetDeletions(
        spreadsheet.accessToken,
        spreadsheet.spreadsheetId,
        "Budgets",
        localBudgetIds
      );
    } catch (error: unknown) {
      errors.push(`Deletion reconciliation (Budgets): ${getGoogleAuthErrorMessage(error)}`);
    }
    // ─────────────────────────────────────────────────────────────────────────


    try {
      await appendSyncLogRow(spreadsheet.accessToken, spreadsheet.spreadsheetId, {
        exportedAt: startedAt,
        transactionsExported,
        budgetsExported,
        notes: errors.length
          ? "partial-failure"
          : transactionsDeleted || budgetsDeleted
          ? `ok (removed ${transactionsDeleted}tx ${budgetsDeleted}bgt)`
          : "ok"
      });
    } catch (error: unknown) {
      errors.push(getGoogleAuthErrorMessage(error));
    }

    try {
      const latestState = useFinanceStore.getState();
      const lastSyncStatus = errors.length
        ? transactionsExported > 0 || budgetsExported > 0
          ? "partial"
          : "failed"
        : "success";
      await writeSummarySheet(
        spreadsheet.accessToken,
        spreadsheet.spreadsheetId,
        latestState.transactions,
        latestState.budgets,
        {
          exportedAt: startedAt,
          lastSyncStatus,
          totalTransactions: latestState.transactions.length,
          totalBudgets: latestState.budgets.length,
          pendingTransactions: latestState.transactions.filter((t) => t.syncStatus === "pending").length,
          pendingBudgets: latestState.budgets.filter((b) => b.syncStatus === "pending").length,
          failedTransactions: latestState.transactions.filter((t) => t.syncStatus === "failed").length,
          failedBudgets: latestState.budgets.filter((b) => b.syncStatus === "failed").length
        }
      );
    } catch (error: unknown) {
      errors.push(getGoogleAuthErrorMessage(error));
    }
  } catch (error: unknown) {
    const failureMessage = getGoogleAuthErrorMessage(error);
    if (transactionIds.length) {
      store.markTransactionsFailed(transactionIds);
    }
    if (budgetIds.length) {
      store.markBudgetsFailed(budgetIds);
    }

    const finishedAt = new Date().toISOString();
    const summary: SyncSummary = {
      mode,
      status: "failed",
      startedAt,
      finishedAt,
      spreadsheetId,
      spreadsheetUrl,
      transactionsAttempted: transactionIds.length,
      budgetsAttempted: budgetIds.length,
      transactionsExported: 0,
      budgetsExported: 0,
      transactionsDeleted: 0,
      budgetsDeleted: 0,
      message: failureMessage
    };

    store.setSyncState({
      spreadsheetId,
      spreadsheetUrl,
      lastSyncError: failureMessage,
      lastSyncStatus: "failed",
      syncInProgress: false
    });
    appendSyncHistory(summary);
    return summary;
  }

  const finishedAt = new Date().toISOString();
  let status: SyncRunStatus;

  if (errors.length && (transactionsExported > 0 || budgetsExported > 0 || transactionsDeleted > 0 || budgetsDeleted > 0)) {
    status = "partial";
  } else if (errors.length) {
    status = "failed";
  } else if (transactionsExported === 0 && budgetsExported === 0 && transactionsDeleted === 0 && budgetsDeleted === 0) {
    // Nothing was uploaded and nothing was deleted: genuinely no-op.
    status = "noop";
  } else {
    status = "success";
  }

  const anythingChanged = transactionsExported > 0 || budgetsExported > 0 || transactionsDeleted > 0 || budgetsDeleted > 0;
  const message = errors.length ? errors.join(" | ") : undefined;
  const summary: SyncSummary = {
    mode,
    status,
    startedAt,
    finishedAt,
    spreadsheetId,
    spreadsheetUrl,
    transactionsAttempted: transactionIds.length,
    budgetsAttempted: budgetIds.length,
    transactionsExported,
    budgetsExported,
    transactionsDeleted,
    budgetsDeleted,
    message
  };

  store.setSyncState({
    spreadsheetId,
    spreadsheetUrl,
    lastSyncAt: anythingChanged ? finishedAt : store.syncState.lastSyncAt,
    lastSyncError: message,
    lastSyncStatus: status,
    syncInProgress: false
  });
  appendSyncHistory(summary);

  return summary;
}
