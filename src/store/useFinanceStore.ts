import AsyncStorage from "@react-native-async-storage/async-storage";
// Expo web can resolve Zustand's ESM export during debug builds, which leaves
// raw import.meta in the generated bundle. Pinning to the CommonJS entrypoints
// keeps the web bundle compatible with classic script loading.
const { create }: typeof import("zustand") = require("zustand/index.js");
const { createJSONStorage, persist }: typeof import("zustand/middleware") = require("zustand/middleware.js");

import { EXPENSE_CATEGORIES } from "../constants/categories";
import { Budget, CustomCategory, SyncState, Transaction, TransactionType } from "../types/finance";
import { getCurrentDateISO, getMonthKey } from "../utils/date";

type TransactionDraft = {
  date: string;
  amount: number;
  category: string;
  type: TransactionType;
  description?: string;
};

type BudgetDraft = {
  month: string;
  category: string;
  amount: number;
};

type FinanceState = {
  selectedMonth: string;
  transactions: Transaction[];
  budgets: Budget[];
  customCategories: CustomCategory[];
  syncState: SyncState;
  setSelectedMonth: (month: string) => void;
  addTransaction: (draft: TransactionDraft) => void;
  updateTransaction: (id: string, draft: TransactionDraft) => void;
  deleteTransaction: (id: string) => void;
  addBudget: (draft: BudgetDraft) => void;
  updateBudget: (id: string, draft: BudgetDraft) => void;
  deleteBudget: (id: string) => void;
  addCustomCategory: (draft: Omit<CustomCategory, "id">) => void;
  updateCustomCategory: (id: string, draft: Omit<CustomCategory, "id">) => void;
  deleteCustomCategory: (id: string) => void;
  markTransactionsSynced: (ids: string[], syncedAt?: string) => void;
  markBudgetsSynced: (ids: string[], syncedAt?: string) => void;
  markTransactionsFailed: (ids: string[]) => void;
  markBudgetsFailed: (ids: string[]) => void;
  setSyncState: (patch: Partial<SyncState>) => void;
};

type StoredTransaction = Omit<Transaction, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt"> &
  Partial<Pick<Transaction, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt">>;

type StoredBudget = Omit<Budget, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt"> &
  Partial<Pick<Budget, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt">>;

type PersistedFinanceState = Partial<Omit<FinanceState, keyof FinanceActions>> & {
  transactions?: StoredTransaction[];
  budgets?: StoredBudget[];
  customCategories?: CustomCategory[];
  syncState?: Partial<SyncState>;
};

type FinanceActions = {
  setSelectedMonth: FinanceState["setSelectedMonth"];
  addTransaction: FinanceState["addTransaction"];
  updateTransaction: FinanceState["updateTransaction"];
  deleteTransaction: FinanceState["deleteTransaction"];
  addBudget: FinanceState["addBudget"];
  updateBudget: FinanceState["updateBudget"];
  deleteBudget: FinanceState["deleteBudget"];
  addCustomCategory: FinanceState["addCustomCategory"];
  updateCustomCategory: FinanceState["updateCustomCategory"];
  deleteCustomCategory: FinanceState["deleteCustomCategory"];
  markTransactionsSynced: FinanceState["markTransactionsSynced"];
  markBudgetsSynced: FinanceState["markBudgetsSynced"];
  markTransactionsFailed: FinanceState["markTransactionsFailed"];
  markBudgetsFailed: FinanceState["markBudgetsFailed"];
  setSyncState: FinanceState["setSyncState"];
};

const currentMonth = getMonthKey(getCurrentDateISO());

function getTimestamp() {
  return new Date().toISOString();
}

function getDateTimestamp(date: string) {
  return `${date}T00:00:00.000Z`;
}

function getMonthTimestamp(month: string) {
  return `${month}-01T00:00:00.000Z`;
}

function createSyncState(): SyncState {
  return {
    googleConnected: false,
    syncInProgress: false,
    syncHistory: []
  };
}

function createPendingTransaction(draft: Omit<Transaction, keyof import("../types/finance").SyncEntityMetadata>): Transaction {
  const timestamp = getTimestamp();
  return {
    ...draft,
    syncStatus: "pending",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function createPendingBudget(draft: Omit<Budget, keyof import("../types/finance").SyncEntityMetadata>): Budget {
  const timestamp = getTimestamp();
  return {
    ...draft,
    syncStatus: "pending",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function normalizeTransaction(transaction: StoredTransaction): Transaction {
  const createdAt = transaction.createdAt ?? getDateTimestamp(transaction.date);
  return {
    ...transaction,
    syncStatus: transaction.syncStatus ?? "pending",
    createdAt,
    updatedAt: transaction.updatedAt ?? createdAt,
    lastSyncedAt: transaction.lastSyncedAt
  };
}

function normalizeBudget(budget: StoredBudget): Budget {
  const createdAt = budget.createdAt ?? getMonthTimestamp(budget.month);
  return {
    ...budget,
    syncStatus: budget.syncStatus ?? "pending",
    createdAt,
    updatedAt: budget.updatedAt ?? createdAt,
    lastSyncedAt: budget.lastSyncedAt
  };
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const seedTransactions: Transaction[] = [
  createPendingTransaction({
    id: "tx-1",
    date: `${currentMonth}-01`,
    amount: 5200,
    category: "Salary",
    type: "income",
    description: "Monthly salary"
  }),
  createPendingTransaction({
    id: "tx-2",
    date: `${currentMonth}-03`,
    amount: 1450,
    category: "Housing",
    type: "expense",
    description: "Rent"
  }),
  createPendingTransaction({
    id: "tx-3",
    date: `${currentMonth}-05`,
    amount: 420,
    category: "Food",
    type: "expense",
    description: "Groceries"
  }),
  createPendingTransaction({
    id: "tx-4",
    date: `${currentMonth}-08`,
    amount: 180,
    category: "Transport",
    type: "expense",
    description: "Fuel and toll"
  }),
  createPendingTransaction({
    id: "tx-5",
    date: `${currentMonth}-12`,
    amount: 320,
    category: "Utilities",
    type: "expense",
    description: "Internet and electricity"
  })
];

const seedBudgets: Budget[] = EXPENSE_CATEGORIES.slice(0, 5).map((category, index) =>
  createPendingBudget({
    id: `budget-${index + 1}`,
    month: currentMonth,
    category,
    amount: [1600, 700, 300, 350, 250][index]
  })
);

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set) => ({
      selectedMonth: currentMonth,
      transactions: seedTransactions,
      budgets: seedBudgets,
      customCategories: [],
      syncState: createSyncState(),
      setSelectedMonth: (month) => set({ selectedMonth: month }),
      addTransaction: (draft) =>
        set((state) => {
          const mutationAt = getTimestamp();
          return {
            transactions: [
              createPendingTransaction({ id: createId("tx"), ...draft }),
              ...state.transactions
            ],
            syncState: {
              ...state.syncState,
              lastLocalMutationAt: mutationAt
            }
          };
        }),
      updateTransaction: (id, draft) =>
        set((state) => {
          const mutationAt = getTimestamp();
          return {
            transactions: state.transactions.map((transaction) =>
              transaction.id === id
                ? {
                    ...transaction,
                    ...draft,
                    syncStatus: "pending",
                    updatedAt: mutationAt,
                    lastSyncedAt: undefined
                  }
                : transaction
            ),
            syncState: {
              ...state.syncState,
              lastLocalMutationAt: mutationAt
            }
          };
        }),
      deleteTransaction: (id) =>
        set((state) => ({
          transactions: state.transactions.filter((transaction) => transaction.id !== id),
          syncState: {
            ...state.syncState,
            lastLocalMutationAt: getTimestamp()
          }
        })),
      addBudget: (draft) =>
        set((state) => {
          const mutationAt = getTimestamp();
          const existing = state.budgets.find(
            (budget) => budget.month === draft.month && budget.category === draft.category
          );

          if (existing) {
            return {
              budgets: state.budgets.map((budget) =>
                budget.id === existing.id
                  ? {
                      ...budget,
                      amount: draft.amount,
                      syncStatus: "pending",
                      updatedAt: mutationAt,
                      lastSyncedAt: undefined
                    }
                  : budget
              ),
              syncState: {
                ...state.syncState,
                lastLocalMutationAt: mutationAt
              }
            };
          }

          return {
            budgets: [createPendingBudget({ id: createId("budget"), ...draft }), ...state.budgets],
            syncState: {
              ...state.syncState,
              lastLocalMutationAt: mutationAt
            }
          };
        }),
      updateBudget: (id, draft) =>
        set((state) => {
          const mutationAt = getTimestamp();
          return {
            budgets: state.budgets.map((budget) =>
              budget.id === id
                ? {
                    ...budget,
                    ...draft,
                    syncStatus: "pending",
                    updatedAt: mutationAt,
                    lastSyncedAt: undefined
                  }
                : budget
            ),
            syncState: {
              ...state.syncState,
              lastLocalMutationAt: mutationAt
            }
          };
        }),
      deleteBudget: (id) =>
        set((state) => ({
          budgets: state.budgets.filter((budget) => budget.id !== id),
          syncState: {
            ...state.syncState,
            lastLocalMutationAt: getTimestamp()
          }
        })),
      addCustomCategory: (draft) =>
        set((state) => ({
          customCategories: [
            ...state.customCategories,
            { id: createId("cat"), ...draft }
          ]
        })),
      updateCustomCategory: (id, draft) =>
        set((state) => ({
          customCategories: state.customCategories.map((cat) =>
            cat.id === id ? { ...cat, ...draft } : cat
          )
        })),
      deleteCustomCategory: (id) =>
        set((state) => ({
          customCategories: state.customCategories.filter((cat) => cat.id !== id)
        })),
      markTransactionsSynced: (ids, syncedAt = getTimestamp()) =>
        set((state) => ({
          transactions: state.transactions.map((transaction) =>
            ids.includes(transaction.id)
              ? {
                  ...transaction,
                  syncStatus: "synced",
                  lastSyncedAt: syncedAt,
                  updatedAt: transaction.updatedAt
                }
              : transaction
          )
        })),
      markBudgetsSynced: (ids, syncedAt = getTimestamp()) =>
        set((state) => ({
          budgets: state.budgets.map((budget) =>
            ids.includes(budget.id)
              ? {
                  ...budget,
                  syncStatus: "synced",
                  lastSyncedAt: syncedAt,
                  updatedAt: budget.updatedAt
                }
              : budget
          )
        })),
      markTransactionsFailed: (ids) =>
        set((state) => ({
          transactions: state.transactions.map((transaction) =>
            ids.includes(transaction.id)
              ? {
                  ...transaction,
                  syncStatus: "failed"
                }
              : transaction
          )
        })),
      markBudgetsFailed: (ids) =>
        set((state) => ({
          budgets: state.budgets.map((budget) =>
            ids.includes(budget.id)
              ? {
                  ...budget,
                  syncStatus: "failed"
                }
              : budget
          )
        })),
      setSyncState: (patch) =>
        set((state) => ({
          syncState: {
            ...state.syncState,
            ...patch
          }
        }))
    }),
    {
      name: "financial-app-store",
      // ─── MIGRATION CONTRACT ────────────────────────────────────────────────────
      // Bump `version` by 1 every time the shape of `transactions`, `budgets`,
      // or `syncState` changes in a way that is not backward-compatible.
      // Add a new case to the switch below for each version increment so that
      // older persisted data is upgraded correctly without data loss.
      //
      // Current version history:
      //   v1 → v2  Added syncStatus / createdAt / updatedAt / lastSyncedAt fields
      //             to Transaction and Budget. normalizeTransaction /
      //             normalizeBudget back-fills missing fields.
      //   v2 → v3  Added customCategories array (persisted). Back-fills to [].
      // ──────────────────────────────────────────────────────────────────────────
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        const state = (persistedState ?? {}) as PersistedFinanceState;

        // Apply version-specific migrations in sequence.
        // Add a new case here (and bump `version` above) for future schema changes.
        switch (version) {
          case 1:
          // v1 → v2: syncStatus / timestamp fields added to entities.
          // Falls through to the common normalisation step below.
          // eslint-disable-next-line no-fallthrough
          default:
            break;
        }

        return {
          ...state,
          transactions: (state.transactions ?? seedTransactions).map(normalizeTransaction),
          budgets: (state.budgets ?? seedBudgets).map(normalizeBudget),
          customCategories: state.customCategories ?? [],
          syncState: {
            // Start from safe defaults …
            ...createSyncState(),
            // … then restore whatever was actually persisted (preserves
            // googleConnected, spreadsheetId, syncHistory, lastSyncAt, etc.) …
            ...state.syncState,
            // … but always reset transient flags that must not survive a restart.
            syncInProgress: false,
            lastSyncError: undefined
          }
        };
      }
    }
  )
);
