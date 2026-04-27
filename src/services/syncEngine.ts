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

  store.setSyncState({
    syncInProgress: true,
    lastSyncError: undefined,
    lastSyncMode: mode
  });

  if (!transactionIds.length && !budgetIds.length) {
    const finishedAt = new Date().toISOString();
    const summary: SyncSummary = {
      mode,
      status: "noop",
      startedAt,
      finishedAt,
      spreadsheetId: store.syncState.spreadsheetId,
      spreadsheetUrl: store.syncState.spreadsheetUrl,
      transactionsAttempted: 0,
      budgetsAttempted: 0,
      transactionsExported: 0,
      budgetsExported: 0,
      message:
        mode === "failed_only"
          ? "No failed records to retry."
          : "No unsynced records were found."
    };

    store.setSyncState({
      syncInProgress: false,
      lastSyncError: undefined,
      lastSyncStatus: "noop"
    });
    appendSyncHistory(summary);
    return summary;
  }

  let spreadsheetId: string | undefined;
  let spreadsheetUrl: string | undefined;
  let transactionsExported = 0;
  let budgetsExported = 0;
  const errors: string[] = [];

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

    try {
      await appendSyncLogRow(spreadsheet.accessToken, spreadsheet.spreadsheetId, {
        exportedAt: startedAt,
        transactionsExported,
        budgetsExported,
        notes: errors.length ? "partial-failure" : "ok"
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
  let status: SyncRunStatus = "success";
  if (errors.length && (transactionsExported > 0 || budgetsExported > 0)) {
    status = "partial";
  } else if (errors.length) {
    status = "failed";
  }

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
    message
  };

  store.setSyncState({
    spreadsheetId,
    spreadsheetUrl,
    lastSyncAt: transactionsExported || budgetsExported ? finishedAt : store.syncState.lastSyncAt,
    lastSyncError: message,
    lastSyncStatus: status,
    syncInProgress: false
  });
  appendSyncHistory(summary);

  return summary;
}
