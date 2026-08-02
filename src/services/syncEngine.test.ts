import { useFinanceStore } from "../store/useFinanceStore";
import { restoreGoogleAuthState } from "./googleAuth";
import {
  appendBudgets,
  appendInvestments,
  appendSyncLogRow,
  appendTransactions,
  createSpreadsheet,
  ensureSpreadsheetStructure,
  reconcileSheetDeletions,
  writeSummarySheet
} from "./googleSheets";
import { syncPendingDataToGoogleSheets } from "./syncEngine";
import { Budget, SyncState, Transaction, Investment } from "../types/finance";

jest.mock("../store/useFinanceStore", () => ({
  useFinanceStore: {
    getState: jest.fn()
  }
}));

jest.mock("./googleAuth", () => ({
  restoreGoogleAuthState: jest.fn(),
  getGoogleAuthErrorMessage: (error: unknown) =>
    error instanceof Error ? error.message : "Unknown sync error"
}));

jest.mock("./googleSheets", () => ({
  createSpreadsheet: jest.fn(),
  ensureSpreadsheetStructure: jest.fn(),
  appendTransactions: jest.fn(),
  appendBudgets: jest.fn(),
  appendInvestments: jest.fn(),
  appendSyncLogRow: jest.fn(),
  writeSummarySheet: jest.fn(),
  reconcileSheetDeletions: jest.fn()
}));

type MockStoreState = {
  transactions: Transaction[];
  budgets: Budget[];
  investments: Investment[];
  syncState: SyncState;
  setSyncState: (patch: Partial<SyncState>) => void;
  markTransactionsSynced: (ids: string[], syncedAt?: string) => void;
  markBudgetsSynced: (ids: string[], syncedAt?: string) => void;
  markInvestmentsSynced: (ids: string[], syncedAt?: string) => void;
  markTransactionsFailed: (ids: string[]) => void;
  markBudgetsFailed: (ids: string[]) => void;
  markInvestmentsFailed: (ids: string[]) => void;
};

let currentStore: MockStoreState;

function makeTransaction(id: string, status: Transaction["syncStatus"]): Transaction {
  return {
    id,
    date: "2026-04-01",
    amount: 10,
    category: "Food",
    type: "expense",
    description: "Item",
    syncStatus: status,
    createdAt: "2026-04-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    lastSyncedAt: status === "synced" ? "2026-04-01T00:00:00.000Z" : undefined
  };
}

function makeBudget(id: string, status: Budget["syncStatus"]): Budget {
  return {
    id,
    month: "2026-04",
    category: "Housing",
    amount: 1000,
    syncStatus: status,
    createdAt: "2026-04-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    lastSyncedAt: status === "synced" ? "2026-04-01T00:00:00.000Z" : undefined
  };
}

function makeInvestment(id: string, status: Investment["syncStatus"]): Investment {
  return {
    id,
    date: "2026-04-01",
    name: "ETF",
    initialValue: 100,
    currentValue: 120,
    syncStatus: status,
    createdAt: "2026-04-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    lastSyncedAt: status === "synced" ? "2026-04-01T00:00:00.000Z" : undefined
  };
}

function createStoreState(params: {
  transactions: Transaction[];
  budgets: Budget[];
  investments?: Investment[];
  syncState?: Partial<SyncState>;
}): MockStoreState {
  const state: MockStoreState = {
    transactions: params.transactions,
    budgets: params.budgets,
    investments: params.investments || [],
    syncState: {
      googleConnected: true,
      syncInProgress: false,
      syncHistory: [],
      spreadsheetId: "sheet-1",
      spreadsheetUrl: "https://docs.google.com/spreadsheets/d/sheet-1",
      ...params.syncState
    },
    setSyncState: (patch) => {
      state.syncState = {
        ...state.syncState,
        ...patch
      };
    },
    markTransactionsSynced: (ids, syncedAt) => {
      state.transactions = state.transactions.map((item) =>
        ids.includes(item.id)
          ? {
              ...item,
              syncStatus: "synced",
              lastSyncedAt: syncedAt
            }
          : item
      );
    },
    markBudgetsSynced: (ids, syncedAt) => {
      state.budgets = state.budgets.map((item) =>
        ids.includes(item.id)
          ? {
              ...item,
              syncStatus: "synced",
              lastSyncedAt: syncedAt
            }
          : item
      );
    },
    markInvestmentsSynced: (ids, syncedAt) => {
      state.investments = state.investments.map((item) =>
        ids.includes(item.id)
          ? {
              ...item,
              syncStatus: "synced",
              lastSyncedAt: syncedAt
            }
          : item
      );
    },
    markTransactionsFailed: (ids) => {
      state.transactions = state.transactions.map((item) =>
        ids.includes(item.id)
          ? {
              ...item,
              syncStatus: "failed"
            }
          : item
      );
    },
    markBudgetsFailed: (ids) => {
      state.budgets = state.budgets.map((item) =>
        ids.includes(item.id)
          ? {
              ...item,
              syncStatus: "failed"
            }
          : item
      );
    },
    markInvestmentsFailed: (ids) => {
      state.investments = state.investments.map((item) =>
        ids.includes(item.id)
          ? {
              ...item,
              syncStatus: "failed"
            }
          : item
      );
    }
  };

  return state;
}

beforeEach(() => {
  jest.clearAllMocks();

  (restoreGoogleAuthState as jest.Mock).mockResolvedValue({
    accessToken: "token",
    userEmail: "test@example.com",
    scopes: [],
    issuedAt: Date.now()
  });

  (createSpreadsheet as jest.Mock).mockResolvedValue({
    spreadsheetId: "sheet-1",
    spreadsheetUrl: "https://docs.google.com/spreadsheets/d/sheet-1"
  });

  (ensureSpreadsheetStructure as jest.Mock).mockResolvedValue({
    spreadsheetId: "sheet-1",
    spreadsheetUrl: "https://docs.google.com/spreadsheets/d/sheet-1"
  });

  (appendTransactions as jest.Mock).mockResolvedValue(undefined);
  (appendBudgets as jest.Mock).mockResolvedValue(undefined);
  (appendInvestments as jest.Mock).mockResolvedValue(undefined);
  (appendSyncLogRow as jest.Mock).mockResolvedValue(undefined);
  (writeSummarySheet as jest.Mock).mockResolvedValue(undefined);
  (reconcileSheetDeletions as jest.Mock).mockResolvedValue(0);

  currentStore = createStoreState({
    transactions: [],
    budgets: [],
    investments: []
  });

  (useFinanceStore.getState as jest.Mock).mockImplementation(() => currentStore);
});

describe("syncPendingDataToGoogleSheets", () => {
  it("returns noop when there is nothing to sync", async () => {
    currentStore = createStoreState({
      transactions: [makeTransaction("tx-synced", "synced")],
      budgets: [makeBudget("budget-synced", "synced")],
      investments: [makeInvestment("inv-synced", "synced")]
    });

    const summary = await syncPendingDataToGoogleSheets("all_unsynced");

    expect(summary.status).toBe("noop");
    expect(summary.transactionsAttempted).toBe(0);
    expect(summary.budgetsAttempted).toBe(0);
    expect(summary.investmentsAttempted).toBe(0);
    expect(summary.transactionsDeleted).toBe(0);
    expect(summary.budgetsDeleted).toBe(0);
    expect(summary.investmentsDeleted).toBe(0);
    expect(currentStore.syncState.lastSyncStatus).toBe("noop");
    expect(currentStore.syncState.syncHistory).toHaveLength(1);
    expect(restoreGoogleAuthState).toHaveBeenCalledTimes(1);
  });

  it("syncs only failed records when using failed_only mode", async () => {
    currentStore = createStoreState({
      transactions: [
        makeTransaction("tx-failed", "failed"),
        makeTransaction("tx-pending", "pending"),
        makeTransaction("tx-synced", "synced")
      ],
      budgets: [makeBudget("budget-failed", "failed"), makeBudget("budget-pending", "pending")],
      investments: [makeInvestment("inv-failed", "failed"), makeInvestment("inv-pending", "pending")]
    });

    const summary = await syncPendingDataToGoogleSheets("failed_only");

    expect(summary.status).toBe("success");
    expect(summary.transactionsAttempted).toBe(1);
    expect(summary.budgetsAttempted).toBe(1);
    expect(summary.investmentsAttempted).toBe(1);
    expect(summary.transactionsExported).toBe(1);
    expect(summary.budgetsExported).toBe(1);
    expect(summary.investmentsExported).toBe(1);

    const transactionsArg = (appendTransactions as jest.Mock).mock.calls[0][2] as Transaction[];
    const budgetsArg = (appendBudgets as jest.Mock).mock.calls[0][2] as Budget[];
    const investmentsArg = (appendInvestments as jest.Mock).mock.calls[0][2] as Investment[];
    expect(transactionsArg.map((item) => item.id)).toEqual(["tx-failed"]);
    expect(budgetsArg.map((item) => item.id)).toEqual(["budget-failed"]);
    expect(investmentsArg.map((item) => item.id)).toEqual(["inv-failed"]);
    expect(currentStore.syncState.lastSyncStatus).toBe("success");
    expect(currentStore.syncState.syncHistory[0]?.mode).toBe("failed_only");
  });

  it("returns partial when one entity type fails and the other succeeds", async () => {
    currentStore = createStoreState({
      transactions: [makeTransaction("tx-pending", "pending")],
      budgets: [makeBudget("budget-pending", "pending")],
      investments: []
    });

    (appendTransactions as jest.Mock).mockRejectedValueOnce(new Error("Transactions append failed"));

    const summary = await syncPendingDataToGoogleSheets("all_unsynced");

    expect(summary.status).toBe("partial");
    expect(summary.transactionsExported).toBe(0);
    expect(summary.budgetsExported).toBe(1);
    expect(summary.message).toContain("Transactions append failed");
    expect(currentStore.transactions[0].syncStatus).toBe("failed");
    expect(currentStore.budgets[0].syncStatus).toBe("synced");
    expect(currentStore.syncState.lastSyncStatus).toBe("partial");
  });

  it("reconciles deletions: removes sheet rows whose local_id no longer exists", async () => {
    currentStore = createStoreState({
      transactions: [makeTransaction("tx-1", "synced")],
      budgets: [makeBudget("budget-1", "synced")],
      investments: [makeInvestment("inv-1", "synced")],
      syncState: { lastSyncAt: "2026-04-01T00:00:00.000Z" }
    });

    (reconcileSheetDeletions as jest.Mock).mockImplementation(
      (_token: string, _sheetId: string, sheetName: string) => {
        return Promise.resolve(sheetName === "Transactions" ? 1 : sheetName === "Investments" ? 2 : 0);
      }
    );

    const summary = await syncPendingDataToGoogleSheets("all_unsynced");

    expect(reconcileSheetDeletions).toHaveBeenCalledWith(
      "token",
      "sheet-1",
      "Transactions",
      new Set(["tx-1"])
    );
    expect(reconcileSheetDeletions).toHaveBeenCalledWith(
      "token",
      "sheet-1",
      "Budgets",
      new Set(["budget-1"])
    );
    expect(reconcileSheetDeletions).toHaveBeenCalledWith(
      "token",
      "sheet-1",
      "Investments",
      new Set(["inv-1"])
    );
    expect(summary.transactionsDeleted).toBe(1);
    expect(summary.budgetsDeleted).toBe(0);
    expect(summary.investmentsDeleted).toBe(2);
    expect(summary.status).toBe("success");
    expect(currentStore.syncState.lastSyncStatus).toBe("success");
  });

  it("syncs pending investments successfully", async () => {
    currentStore = createStoreState({
      transactions: [],
      budgets: [],
      investments: [makeInvestment("inv-pending", "pending")]
    });

    const summary = await syncPendingDataToGoogleSheets("all_unsynced");

    expect(summary.status).toBe("success");
    expect(summary.investmentsAttempted).toBe(1);
    expect(summary.investmentsExported).toBe(1);
    expect(appendInvestments).toHaveBeenCalledTimes(1);
    expect(currentStore.investments[0].syncStatus).toBe("synced");
  });
});
