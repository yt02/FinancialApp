import {
  Budget,
  Investment,
  SyncHistoryEntry,
  SyncRunMode,
  SyncRunStatus,
  Transaction
} from "../types/finance";
import {
  appendBudgets,
  appendInvestments,
  appendSyncLogRow,
  appendTransactions,
  createSpreadsheet,
  ensureSpreadsheetStructure,
  reconcileSheetDeletions,
  writeSummarySheet,
  searchExistingSpreadsheets,
  fetchSheetRows,
  parseTransactionRow,
  parseBudgetRow,
  parseInvestmentRow
} from "./googleSheets";
import { getGoogleAuthErrorMessage, restoreGoogleAuthState } from "./googleAuth";
import { useFinanceStore, seedTransactions, seedBudgets } from "../store/useFinanceStore";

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
  investmentsAttempted: number;
  transactionsExported: number;
  budgetsExported: number;
  investmentsExported: number;
  /** Number of stale rows removed from the Transactions sheet (locally deleted records) */
  transactionsDeleted: number;
  /** Number of stale rows removed from the Budgets sheet (locally deleted records) */
  budgetsDeleted: number;
  /** Number of stale rows removed from the Investments sheet (locally deleted records) */
  investmentsDeleted: number;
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

function getInvestmentsForMode(investments: Investment[] = [], mode: SyncRunMode) {
  const list = investments ?? [];
  if (mode === "failed_only") {
    return list.filter((investment) => investment.syncStatus === "failed");
  }

  return list.filter((investment) => investment.syncStatus !== "synced");
}

export async function pullAndSyncFromGoogleSheets(accessToken: string, spreadsheetId: string): Promise<void> {
  const store = useFinanceStore.getState();

  console.log("[RESTORE DEBUG] Starting pullAndSyncFromGoogleSheets with ID:", spreadsheetId);

  // Fetch sheet rows
  const transactionRows = await fetchSheetRows(accessToken, spreadsheetId, "Transactions!A2:I");
  const budgetRows = await fetchSheetRows(accessToken, spreadsheetId, "Budgets!A2:G");
  const investmentRows = await fetchSheetRows(accessToken, spreadsheetId, "Investments!A2:I");

  console.log("[RESTORE DEBUG] Fetched rows count - Transactions:", transactionRows.length, "Budgets:", budgetRows.length, "Investments:", investmentRows.length);
  if (transactionRows.length > 0) {
    console.log("[RESTORE DEBUG] First transaction row sample:", JSON.stringify(transactionRows[0]));
  }

  // Parse them
  const sheetTransactions = transactionRows
    .map(parseTransactionRow)
    .filter((t): t is Transaction => t !== null);
  const sheetBudgets = budgetRows
    .map(parseBudgetRow)
    .filter((b): b is Budget => b !== null);
  const sheetInvestments = investmentRows
    .map(parseInvestmentRow)
    .filter((i): i is Investment => i !== null);

  console.log("[RESTORE DEBUG] Parsed counts - Transactions:", sheetTransactions.length, "Budgets:", sheetBudgets.length, "Investments:", sheetInvestments.length);

  // Helper to merge lists of objects by ID, keeping the newer updatedAt
  const mergeEntities = <T extends { id: string; updatedAt: string }>(localList: T[], sheetList: T[]): T[] => {
    const localMap = new Map(localList.map((item) => [item.id, item]));

    for (const sheetItem of sheetList) {
      const localItem = localMap.get(sheetItem.id);
      if (!localItem) {
        localMap.set(sheetItem.id, sheetItem);
      } else {
        const localTime = new Date(localItem.updatedAt).getTime();
        const sheetTime = new Date(sheetItem.updatedAt).getTime();
        if (sheetTime > localTime) {
          localMap.set(sheetItem.id, {
            ...localItem,
            ...sheetItem,
            syncStatus: "synced"
          });
        }
      }
    }

    return Array.from(localMap.values());
  };

  // Determine if local state is just the default seed/mock data
  const isDefaultTransactions =
    store.transactions.length === seedTransactions.length &&
    store.transactions.every((t, i) => t.id === seedTransactions[i].id);

  const isDefaultBudgets =
    store.budgets.length === seedBudgets.length &&
    store.budgets.every((b, i) => b.id === seedBudgets[i].id);

  // Check if local database has only mock data (even if some were deleted, so count is smaller)
  const localHasOnlyMockData = store.transactions.every((localTx) =>
    seedTransactions.some((seedTx) => seedTx.id === localTx.id)
  );

  const localBudgetsHaveOnlyMockData = store.budgets.every((localBgt) =>
    seedBudgets.some((seedBgt) => seedBgt.id === localBgt.id)
  );

  console.log("[RESTORE DEBUG] isDefaultTransactions:", isDefaultTransactions, "localHasOnlyMockData:", localHasOnlyMockData);
  console.log("[RESTORE DEBUG] isDefaultBudgets:", isDefaultBudgets, "localBudgetsHaveOnlyMockData:", localBudgetsHaveOnlyMockData);
  console.log("[RESTORE DEBUG] Local transactions count before merge:", store.transactions.length);

  // Overwrite if it's default seed data or contains only mock data, and sheet has real data, otherwise merge.
  const mergedTransactions =
    (isDefaultTransactions || localHasOnlyMockData) && sheetTransactions.length > 0
      ? sheetTransactions
      : mergeEntities(store.transactions, sheetTransactions);

  const mergedBudgets =
    (isDefaultBudgets || localBudgetsHaveOnlyMockData) && sheetBudgets.length > 0
      ? sheetBudgets
      : mergeEntities(store.budgets, sheetBudgets);

  const mergedInvestments = mergeEntities(store.investments || [], sheetInvestments);

  console.log("[RESTORE DEBUG] Merged counts - Transactions:", mergedTransactions.length, "Budgets:", mergedBudgets.length);

  useFinanceStore.setState({
    transactions: mergedTransactions,
    budgets: mergedBudgets,
    investments: mergedInvestments,
    syncState: {
      ...store.syncState,
      lastSyncAt: new Date().toISOString()
    }
  });

  console.log("[RESTORE DEBUG] State successfully written to store. lastSyncAt set to:", new Date().toISOString());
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

  // 1. Search Google Drive for any existing spreadsheet
  const matchingFiles = await searchExistingSpreadsheets(authState.accessToken);
  if (matchingFiles && matchingFiles.length > 0) {
    // Take the most recently modified matching sheet
    const existing = matchingFiles[0];
    const url = `https://docs.google.com/spreadsheets/d/${existing.id}/edit`;

    // Save to state
    financeState.setSyncState({
      spreadsheetId: existing.id,
      spreadsheetUrl: url
    });

    // Pull data
    await pullAndSyncFromGoogleSheets(authState.accessToken, existing.id);

    const ensured = await ensureSpreadsheetStructure(authState.accessToken, existing.id);

    return {
      accessToken: authState.accessToken,
      spreadsheetId: ensured.spreadsheetId,
      spreadsheetUrl: ensured.spreadsheetUrl ?? url
    };
  }

  // 2. No matching sheet found, create a new one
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
  const candidatesInvestments = getInvestmentsForMode(store.investments || [], mode);
  const transactionIds = candidatesTransactions.map((transaction) => transaction.id);
  const budgetIds = candidatesBudgets.map((budget) => budget.id);
  const investmentIds = candidatesInvestments.map((inv) => inv.id);
  const startedAt = new Date().toISOString();

  // ── Snapshot local IDs before any mutations (used for deletion reconciliation)
  const localTransactionIds = new Set(store.transactions.map((t) => t.id));
  const localBudgetIds = new Set(store.budgets.map((b) => b.id));
  const localInvestmentIds = new Set((store.investments || []).map((inv) => inv.id));

  store.setSyncState({
    syncInProgress: true,
    lastSyncError: undefined,
    lastSyncMode: mode
  });

  let spreadsheetId: string | undefined;
  let spreadsheetUrl: string | undefined;
  let transactionsExported = 0;
  let budgetsExported = 0;
  let investmentsExported = 0;
  let transactionsDeleted = 0;
  let budgetsDeleted = 0;
  let investmentsDeleted = 0;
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

    if (investmentIds.length) {
      try {
        await appendInvestments(
          spreadsheet.accessToken,
          spreadsheet.spreadsheetId,
          candidatesInvestments,
          startedAt
        );
        store.markInvestmentsSynced(investmentIds, startedAt);
        investmentsExported = investmentIds.length;
      } catch (error: unknown) {
        store.markInvestmentsFailed(investmentIds);
        errors.push(getGoogleAuthErrorMessage(error));
      }
    }

    // ── Deletion reconciliation ────────────────────────────────────────────────
    const hasSyncedBefore = Boolean(store.syncState.lastSyncAt);
    if (hasSyncedBefore) {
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

      try {
        investmentsDeleted = await reconcileSheetDeletions(
          spreadsheet.accessToken,
          spreadsheet.spreadsheetId,
          "Investments",
          localInvestmentIds
        );
      } catch (error: unknown) {
        errors.push(`Deletion reconciliation (Investments): ${getGoogleAuthErrorMessage(error)}`);
      }
    } else {
      console.log("First sync for this device: skipping deletion reconciliation to protect existing spreadsheet records.");
    }
    // ─────────────────────────────────────────────────────────────────────────

    try {
      await appendSyncLogRow(spreadsheet.accessToken, spreadsheet.spreadsheetId, {
        exportedAt: startedAt,
        transactionsExported,
        budgetsExported,
        notes: errors.length
          ? "partial-failure"
          : transactionsDeleted || budgetsDeleted || investmentsDeleted
          ? `ok (removed ${transactionsDeleted}tx ${budgetsDeleted}bgt ${investmentsDeleted}inv)`
          : "ok"
      });
    } catch (error: unknown) {
      errors.push(getGoogleAuthErrorMessage(error));
    }

    try {
      const latestState = useFinanceStore.getState();
      const lastSyncStatus = errors.length
        ? (transactionsExported > 0 || budgetsExported > 0 || investmentsExported > 0)
          ? "partial"
          : "failed"
        : "success";
      await writeSummarySheet(
        spreadsheet.accessToken,
        spreadsheet.spreadsheetId,
        latestState.transactions,
        latestState.budgets,
        latestState.investments || [],
        {
          exportedAt: startedAt,
          lastSyncStatus,
          totalTransactions: latestState.transactions.length,
          totalBudgets: latestState.budgets.length,
          totalInvestments: (latestState.investments || []).length,
          pendingTransactions: latestState.transactions.filter((t) => t.syncStatus === "pending").length,
          pendingBudgets: latestState.budgets.filter((b) => b.syncStatus === "pending").length,
          pendingInvestments: (latestState.investments || []).filter((inv) => inv.syncStatus === "pending").length,
          failedTransactions: latestState.transactions.filter((t) => t.syncStatus === "failed").length,
          failedBudgets: latestState.budgets.filter((b) => b.syncStatus === "failed").length,
          failedInvestments: (latestState.investments || []).filter((inv) => inv.syncStatus === "failed").length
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
    if (investmentIds.length) {
      store.markInvestmentsFailed(investmentIds);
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
      investmentsAttempted: investmentIds.length,
      transactionsExported: 0,
      budgetsExported: 0,
      investmentsExported: 0,
      transactionsDeleted: 0,
      budgetsDeleted: 0,
      investmentsDeleted: 0,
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

  if (errors.length && (transactionsExported > 0 || budgetsExported > 0 || investmentsExported > 0 || transactionsDeleted > 0 || budgetsDeleted > 0 || investmentsDeleted > 0)) {
    status = "partial";
  } else if (errors.length) {
    status = "failed";
  } else if (transactionsExported === 0 && budgetsExported === 0 && investmentsExported === 0 && transactionsDeleted === 0 && budgetsDeleted === 0 && investmentsDeleted === 0) {
    // Nothing was uploaded and nothing was deleted: genuinely no-op.
    status = "noop";
  } else {
    status = "success";
  }

  const anythingChanged = transactionsExported > 0 || budgetsExported > 0 || investmentsExported > 0 || transactionsDeleted > 0 || budgetsDeleted > 0 || investmentsDeleted > 0;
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
    investmentsAttempted: investmentIds.length,
    transactionsExported,
    budgetsExported,
    investmentsExported,
    transactionsDeleted,
    budgetsDeleted,
    investmentsDeleted,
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
