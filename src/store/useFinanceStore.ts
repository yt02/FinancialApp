import AsyncStorage from "@react-native-async-storage/async-storage";
// Expo web can resolve Zustand's ESM export during debug builds, which leaves
// raw import.meta in the generated bundle. Pinning to the CommonJS entrypoints
// keeps the web bundle compatible with classic script loading.
const { create }: typeof import("zustand") = require("zustand/index.js");
const { createJSONStorage, persist }: typeof import("zustand/middleware") = require("zustand/middleware.js");

import { EXPENSE_CATEGORIES } from "../constants/categories";
import { Budget, CustomCategory, Investment, SyncState, Transaction, TransactionType } from "../types/finance";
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

type InvestmentDraft = {
  date: string;
  name: string;
  initialValue: number;
  currentValue: number;
  description?: string;
};

type FinanceState = {
  selectedMonth: string;
  transactions: Transaction[];
  budgets: Budget[];
  investments: Investment[];
  customCategories: CustomCategory[];
  syncState: SyncState;
  setSelectedMonth: (month: string) => void;
  addTransaction: (draft: TransactionDraft) => void;
  updateTransaction: (id: string, draft: TransactionDraft) => void;
  deleteTransaction: (id: string) => void;
  addBudget: (draft: BudgetDraft) => void;
  updateBudget: (id: string, draft: BudgetDraft) => void;
  deleteBudget: (id: string) => void;
  addInvestment: (draft: InvestmentDraft) => void;
  updateInvestment: (id: string, draft: Partial<Omit<Investment, "id">>) => void;
  deleteInvestment: (id: string) => void;
  addCustomCategory: (draft: Omit<CustomCategory, "id">) => void;
  updateCustomCategory: (id: string, draft: Omit<CustomCategory, "id">) => void;
  deleteCustomCategory: (id: string) => void;
  markTransactionsSynced: (ids: string[], syncedAt?: string) => void;
  markBudgetsSynced: (ids: string[], syncedAt?: string) => void;
  markInvestmentsSynced: (ids: string[], syncedAt?: string) => void;
  markTransactionsFailed: (ids: string[]) => void;
  markBudgetsFailed: (ids: string[]) => void;
  markInvestmentsFailed: (ids: string[]) => void;
  setSyncState: (patch: Partial<SyncState>) => void;
};

type StoredTransaction = Omit<Transaction, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt"> &
  Partial<Pick<Transaction, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt">>;

type StoredBudget = Omit<Budget, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt"> &
  Partial<Pick<Budget, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt">>;

type StoredInvestment = Omit<Investment, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt"> &
  Partial<Pick<Investment, "syncStatus" | "createdAt" | "updatedAt" | "lastSyncedAt">>;

type PersistedFinanceState = Partial<Omit<FinanceState, keyof FinanceActions>> & {
  transactions?: StoredTransaction[];
  budgets?: StoredBudget[];
  investments?: StoredInvestment[];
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
  addInvestment: FinanceState["addInvestment"];
  updateInvestment: FinanceState["updateInvestment"];
  deleteInvestment: FinanceState["deleteInvestment"];
  addCustomCategory: FinanceState["addCustomCategory"];
  updateCustomCategory: FinanceState["updateCustomCategory"];
  deleteCustomCategory: FinanceState["deleteCustomCategory"];
  markTransactionsSynced: FinanceState["markTransactionsSynced"];
  markBudgetsSynced: FinanceState["markBudgetsSynced"];
  markInvestmentsSynced: FinanceState["markInvestmentsSynced"];
  markTransactionsFailed: FinanceState["markTransactionsFailed"];
  markBudgetsFailed: FinanceState["markBudgetsFailed"];
  markInvestmentsFailed: FinanceState["markInvestmentsFailed"];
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

function createPendingInvestment(draft: Omit<Investment, keyof import("../types/finance").SyncEntityMetadata>): Investment {
  const timestamp = getTimestamp();
  return {
    ...draft,
    syncStatus: "pending",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function normalizeInvestment(investment: StoredInvestment): Investment {
  const createdAt = investment.createdAt ?? getDateTimestamp(investment.date);
  return {
    ...investment,
    syncStatus: investment.syncStatus ?? "pending",
    createdAt,
    updatedAt: investment.updatedAt ?? createdAt,
    lastSyncedAt: investment.lastSyncedAt
  };
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const seedTransactions: Transaction[] = [
  {
    "id": "tx-1783174292321-vfsq49",
    "date": "2026-07-04",
    "category": "Transport",
    "type": "expense",
    "amount": 3,
    "description": "Grab",
    "syncStatus": "synced",
    "createdAt": "2026-07-04T14:11:32.321Z",
    "updatedAt": "2026-07-04T14:11:32.321Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783174279456-q6h9fm",
    "date": "2026-07-04",
    "category": "Food",
    "type": "expense",
    "amount": 15.6,
    "description": "Sizzling Dinner and Mixue",
    "syncStatus": "synced",
    "createdAt": "2026-07-04T14:11:19.456Z",
    "updatedAt": "2026-07-04T14:11:19.456Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783174259965-i7ecga",
    "date": "2026-07-04",
    "category": "Food",
    "type": "expense",
    "amount": 13.7,
    "description": "Koi The",
    "syncStatus": "synced",
    "createdAt": "2026-07-04T14:10:59.965Z",
    "updatedAt": "2026-07-04T14:10:59.965Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783174251657-d6qcnc",
    "date": "2026-07-04",
    "category": "Food",
    "type": "expense",
    "amount": 8,
    "description": "Pandan Layer Cake",
    "syncStatus": "synced",
    "createdAt": "2026-07-04T14:10:51.657Z",
    "updatedAt": "2026-07-04T14:10:51.657Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783174239981-77wm4d",
    "date": "2026-07-04",
    "category": "Food",
    "type": "expense",
    "amount": 32.2,
    "description": "盛发桥底巴生肉骨茶",
    "syncStatus": "synced",
    "createdAt": "2026-07-04T14:10:39.981Z",
    "updatedAt": "2026-07-04T14:10:39.981Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783174222400-y26gsq",
    "date": "2026-07-03",
    "category": "Food",
    "type": "expense",
    "amount": 13.1,
    "description": "饺子拌面",
    "syncStatus": "synced",
    "createdAt": "2026-07-04T14:10:22.400Z",
    "updatedAt": "2026-07-04T14:10:22.400Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783129580305-2zxv30",
    "date": "2026-07-03",
    "category": "Transport",
    "type": "expense",
    "amount": 5.2,
    "description": "MRT LRT",
    "syncStatus": "synced",
    "createdAt": "2026-07-04T01:46:20.305Z",
    "updatedAt": "2026-07-04T01:46:20.305Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783072860264-5eql7c",
    "date": "2026-07-03",
    "category": "Food",
    "type": "expense",
    "amount": 20.5,
    "description": "Mama Thai IOI",
    "syncStatus": "synced",
    "createdAt": "2026-07-03T10:01:00.264Z",
    "updatedAt": "2026-07-03T10:01:00.264Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783072849071-fzo75x",
    "date": "2026-07-03",
    "category": "Food",
    "type": "expense",
    "amount": 2.76,
    "description": "Luckin Coffee",
    "syncStatus": "synced",
    "createdAt": "2026-07-03T10:00:49.071Z",
    "updatedAt": "2026-07-04T14:16:21.844Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1783009058170-2adl4z",
    "date": "2026-07-02",
    "category": "Other Expense",
    "type": "expense",
    "amount": 13,
    "description": "GB",
    "syncStatus": "synced",
    "createdAt": "2026-07-02T16:17:38.170Z",
    "updatedAt": "2026-07-02T16:17:38.170Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782920591523-2eh62y",
    "date": "2026-06-30",
    "category": "Food",
    "type": "expense",
    "amount": 14.67,
    "description": "Drinks",
    "syncStatus": "synced",
    "createdAt": "2026-07-01T15:43:11.523Z",
    "updatedAt": "2026-07-01T15:43:11.523Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782916979030-v5ghdt",
    "date": "2026-07-01",
    "category": "Sports",
    "type": "expense",
    "amount": 12,
    "description": "Badminton",
    "syncStatus": "synced",
    "createdAt": "2026-07-01T14:42:59.030Z",
    "updatedAt": "2026-07-01T14:42:59.030Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782840490023-g4tzy7",
    "date": "2026-06-30",
    "category": "Sports",
    "type": "expense",
    "amount": 10,
    "description": "Pickleball",
    "syncStatus": "synced",
    "createdAt": "2026-06-30T17:28:10.023Z",
    "updatedAt": "2026-06-30T17:28:10.023Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782836287967-w890n5",
    "date": "2026-06-30",
    "category": "Other Expense",
    "type": "expense",
    "amount": 12,
    "description": "GB",
    "syncStatus": "synced",
    "createdAt": "2026-06-30T16:18:07.967Z",
    "updatedAt": "2026-06-30T16:18:07.967Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782799360296-nj00i0",
    "date": "2026-06-29",
    "category": "Sports",
    "type": "expense",
    "amount": 7.8,
    "description": "Badminton",
    "syncStatus": "synced",
    "createdAt": "2026-06-30T06:02:40.296Z",
    "updatedAt": "2026-06-30T06:02:40.296Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782777516218-ndwu8x",
    "date": "2026-06-29",
    "category": "Food",
    "type": "expense",
    "amount": 3.3,
    "description": "Teh o ais limau",
    "syncStatus": "synced",
    "createdAt": "2026-06-29T23:58:36.218Z",
    "updatedAt": "2026-06-29T23:58:36.218Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782777452643-6ks8qb",
    "date": "2026-06-28",
    "category": "Transport",
    "type": "expense",
    "amount": 3.5,
    "description": "Pudu - Serdang Raya Selatan",
    "syncStatus": "synced",
    "createdAt": "2026-06-29T23:57:32.643Z",
    "updatedAt": "2026-06-29T23:57:32.643Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782777408311-wa8vtn",
    "date": "2026-06-28",
    "category": "Food",
    "type": "expense",
    "amount": 4.1,
    "description": "Bila bila mart",
    "syncStatus": "synced",
    "createdAt": "2026-06-29T23:56:48.311Z",
    "updatedAt": "2026-06-29T23:56:48.311Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782777395840-qq4yme",
    "date": "2026-06-28",
    "category": "Food",
    "type": "expense",
    "amount": 8,
    "description": "四眼仔炸鸡 nasi lemak",
    "syncStatus": "synced",
    "createdAt": "2026-06-29T23:56:35.840Z",
    "updatedAt": "2026-06-29T23:56:35.840Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782653771287-t4gov0",
    "date": "2026-06-28",
    "category": "Transport",
    "type": "expense",
    "amount": 13,
    "description": "Grab Serdang Raya Selatan - Royal Park",
    "syncStatus": "synced",
    "createdAt": "2026-06-28T13:36:11.287Z",
    "updatedAt": "2026-06-28T13:36:11.287Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782619587251-tihv7a",
    "date": "2026-06-27",
    "category": "Stock",
    "type": "income",
    "amount": 1935.23,
    "description": "PBB ROFS Income May 2026",
    "syncStatus": "synced",
    "createdAt": "2026-06-28T04:06:27.251Z",
    "updatedAt": "2026-06-28T04:06:27.251Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782619127508-oup22x",
    "date": "2026-06-27",
    "category": "Transport",
    "type": "expense",
    "amount": 3,
    "description": "Pudu - Maluri",
    "syncStatus": "synced",
    "createdAt": "2026-06-28T03:58:47.508Z",
    "updatedAt": "2026-06-28T03:58:47.508Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782619106398-tm2bj6",
    "date": "2026-06-26",
    "category": "Transport",
    "type": "expense",
    "amount": 3.7,
    "description": "Sg Besi - Pudu",
    "syncStatus": "synced",
    "createdAt": "2026-06-28T03:58:26.398Z",
    "updatedAt": "2026-06-28T03:58:26.398Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782619014519-a7kqq8",
    "date": "2026-06-27",
    "category": "Food",
    "type": "expense",
    "amount": 13.9,
    "description": "Chapanda",
    "syncStatus": "synced",
    "createdAt": "2026-06-28T03:56:54.519Z",
    "updatedAt": "2026-06-28T03:56:54.519Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782618999364-vgdtwp",
    "date": "2026-06-27",
    "category": "Entertainment",
    "type": "expense",
    "amount": 36,
    "description": "Toy Story 5",
    "syncStatus": "synced",
    "createdAt": "2026-06-28T03:56:39.364Z",
    "updatedAt": "2026-06-28T03:56:39.364Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782618973341-ijz37c",
    "date": "2026-06-27",
    "category": "Food",
    "type": "expense",
    "amount": 34.9,
    "description": "饺子伴面",
    "syncStatus": "synced",
    "createdAt": "2026-06-28T03:56:13.341Z",
    "updatedAt": "2026-06-28T03:56:13.341Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782479171140-7sfrtr",
    "date": "2026-06-26",
    "category": "Transport",
    "type": "expense",
    "amount": 15,
    "description": "Royal park to MRT sg besi",
    "syncStatus": "synced",
    "createdAt": "2026-06-26T13:06:11.141Z",
    "updatedAt": "2026-06-26T13:06:11.141Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782469389585-1lpm32",
    "date": "2026-06-26",
    "category": "Other Expense",
    "type": "expense",
    "amount": 7,
    "description": "GB",
    "syncStatus": "synced",
    "createdAt": "2026-06-26T10:23:09.586Z",
    "updatedAt": "2026-06-26T10:23:09.586Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782436070985-7rcwqk",
    "date": "2026-06-26",
    "category": "Insurance",
    "type": "expense",
    "amount": 240,
    "description": "0626 GE",
    "syncStatus": "synced",
    "createdAt": "2026-06-26T01:07:50.985Z",
    "updatedAt": "2026-06-26T01:07:50.985Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782406144970-10jplt",
    "date": "2026-06-25",
    "category": "Sports",
    "type": "expense",
    "amount": 9.5,
    "description": "Badminton",
    "syncStatus": "synced",
    "createdAt": "2026-06-25T16:49:04.970Z",
    "updatedAt": "2026-06-25T16:49:04.970Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782406132276-tcj3cq",
    "date": "2026-06-25",
    "category": "Other Expense",
    "type": "expense",
    "amount": 3,
    "description": "GB",
    "syncStatus": "synced",
    "createdAt": "2026-06-25T16:48:52.276Z",
    "updatedAt": "2026-06-25T16:48:52.276Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782406120177-s4i3wo",
    "date": "2026-06-24",
    "category": "Other Expense",
    "type": "expense",
    "amount": 16,
    "description": "GB",
    "syncStatus": "synced",
    "createdAt": "2026-06-25T16:48:40.177Z",
    "updatedAt": "2026-06-25T16:48:40.177Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782366305973-7jr8w9",
    "date": "2026-06-25",
    "category": "Salary",
    "type": "income",
    "amount": 3152.5,
    "description": "0626 Salary",
    "syncStatus": "synced",
    "createdAt": "2026-06-25T05:45:05.973Z",
    "updatedAt": "2026-06-25T05:45:05.973Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782217210758-mdc07k",
    "date": "2026-06-23",
    "category": "Other Expense",
    "type": "expense",
    "amount": 11,
    "description": "宝贝午餐",
    "syncStatus": "synced",
    "createdAt": "2026-06-23T12:20:10.758Z",
    "updatedAt": "2026-06-23T12:20:10.758Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782056187070-40ewvo",
    "date": "2026-06-21",
    "category": "Utilities",
    "type": "expense",
    "amount": 25,
    "description": "Digi",
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:36:27.071Z",
    "updatedAt": "2026-06-21T15:36:27.071Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782055941165-ek095g",
    "date": "2026-06-21",
    "category": "Food",
    "type": "expense",
    "amount": 87.8,
    "description": "Sushi Zanmai",
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:21.165Z",
    "updatedAt": "2026-06-21T15:32:21.165Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782055892458-bulsql",
    "date": "2026-06-21",
    "category": "Transport",
    "type": "expense",
    "amount": 2.6,
    "description": "Pudu - Imbi 来回",
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:31:32.458Z",
    "updatedAt": "2026-06-21T15:31:32.458Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782015780473-h4olaz",
    "date": "2026-06-22",
    "category": "Food",
    "type": "expense",
    "amount": 8.9,
    "description": "板面",
    "syncStatus": "synced",
    "createdAt": "2026-06-21T04:23:00.473Z",
    "updatedAt": "2026-06-21T04:23:00.473Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782015766990-gbojbj",
    "date": "2026-06-20",
    "category": "Other Expense",
    "type": "expense",
    "amount": 57,
    "description": "买衣服给宝贝",
    "syncStatus": "synced",
    "createdAt": "2026-06-21T04:22:46.990Z",
    "updatedAt": "2026-06-21T04:22:46.990Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782015748503-vo4zq1",
    "date": "2026-06-20",
    "category": "Food",
    "type": "expense",
    "amount": 22.1,
    "description": "Luna luna",
    "syncStatus": "synced",
    "createdAt": "2026-06-21T04:22:28.503Z",
    "updatedAt": "2026-06-21T04:22:28.503Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782015709427-hmzrie",
    "date": "2026-06-20",
    "category": "Entertainment",
    "type": "expense",
    "amount": 28.15,
    "description": "Karaoke Manekineko",
    "syncStatus": "synced",
    "createdAt": "2026-06-21T04:21:49.427Z",
    "updatedAt": "2026-06-21T04:22:08.026Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1782015684257-jq3aa8",
    "date": "2026-06-20",
    "category": "Food",
    "type": "expense",
    "amount": 10,
    "description": "咖喱云吞面",
    "syncStatus": "synced",
    "createdAt": "2026-06-21T04:21:24.257Z",
    "updatedAt": "2026-06-21T04:21:24.257Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781845485923-sr43m2",
    "date": "2026-06-19",
    "category": "Food",
    "type": "expense",
    "amount": 15.4,
    "description": "便当",
    "syncStatus": "synced",
    "createdAt": "2026-06-19T05:04:45.923Z",
    "updatedAt": "2026-06-19T05:04:45.923Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781761607678-60espx",
    "date": "2026-06-18",
    "category": "Food",
    "type": "expense",
    "amount": 7.5,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-06-18T05:46:47.678Z",
    "updatedAt": "2026-06-18T05:46:47.678Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781616729494-weorye",
    "date": "2026-06-16",
    "category": "Food",
    "type": "expense",
    "amount": 38.5,
    "description": "乐厨gaya",
    "syncStatus": "synced",
    "createdAt": "2026-06-16T13:32:09.494Z",
    "updatedAt": "2026-06-16T13:32:09.494Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781538403090-40l2fo",
    "date": "2026-07-05",
    "category": "Transport",
    "type": "expense",
    "amount": 59,
    "description": "TBS - Johor Jaya",
    "syncStatus": "synced",
    "createdAt": "2026-06-15T15:46:43.090Z",
    "updatedAt": "2026-06-15T15:46:43.090Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781538392313-xyavxm",
    "date": "2026-06-19",
    "category": "Transport",
    "type": "expense",
    "amount": 47.5,
    "description": "Johor Jaya - TBS",
    "syncStatus": "synced",
    "createdAt": "2026-06-15T15:46:32.313Z",
    "updatedAt": "2026-06-15T15:46:32.313Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781537276267-04feyg",
    "date": "2026-06-15",
    "category": "Sports",
    "type": "expense",
    "amount": 9,
    "description": "Pickleball",
    "syncStatus": "synced",
    "createdAt": "2026-06-15T15:27:56.267Z",
    "updatedAt": "2026-06-15T15:27:56.267Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781501944324-n0f6ht",
    "date": "2026-06-15",
    "category": "Food",
    "type": "expense",
    "amount": 7,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-06-15T05:39:04.324Z",
    "updatedAt": "2026-06-15T05:39:04.324Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781353738989-k3hn7j",
    "date": "2026-06-13",
    "category": "Transport",
    "type": "expense",
    "amount": 50,
    "description": "Petrol",
    "syncStatus": "synced",
    "createdAt": "2026-06-13T12:28:58.989Z",
    "updatedAt": "2026-06-13T12:28:58.989Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781275256629-gumel6",
    "date": "2026-06-12",
    "category": "Food",
    "type": "expense",
    "amount": 7,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-06-12T14:40:56.629Z",
    "updatedAt": "2026-06-12T14:40:56.629Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781099332554-vxp2w8",
    "date": "2026-08-05",
    "category": "Travel",
    "type": "expense",
    "amount": 712.8,
    "description": "东京来回机票",
    "syncStatus": "synced",
    "createdAt": "2026-06-10T13:48:52.554Z",
    "updatedAt": "2026-06-10T13:48:52.554Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781099191214-9x79p3",
    "date": "2026-08-07",
    "category": "Travel",
    "type": "expense",
    "amount": 201,
    "description": "花火大会座位",
    "syncStatus": "synced",
    "createdAt": "2026-06-10T13:46:31.214Z",
    "updatedAt": "2026-06-10T13:46:31.214Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781097945076-tqgmqb",
    "date": "2026-06-10",
    "category": "Food",
    "type": "expense",
    "amount": 11.66,
    "description": "潮江一品",
    "syncStatus": "synced",
    "createdAt": "2026-06-10T13:25:45.076Z",
    "updatedAt": "2026-06-10T13:25:52.776Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781097938404-ap30tf",
    "date": "2026-06-09",
    "category": "Food",
    "type": "expense",
    "amount": 8,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-06-10T13:25:38.404Z",
    "updatedAt": "2026-06-10T13:25:38.404Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1781097930763-gawaka",
    "date": "2026-06-08",
    "category": "Food",
    "type": "expense",
    "amount": 7.5,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-06-10T13:25:30.763Z",
    "updatedAt": "2026-06-10T13:25:30.763Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780828893824-rn5w0c",
    "date": "2026-06-07",
    "category": "Other Expense",
    "type": "expense",
    "amount": 52.34,
    "description": "Shopee dx",
    "syncStatus": "synced",
    "createdAt": "2026-06-07T10:41:33.824Z",
    "updatedAt": "2026-06-07T10:41:33.824Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780823667445-4pye6v",
    "date": "2026-06-06",
    "category": "Food",
    "type": "expense",
    "amount": 9.1,
    "description": "Coke + 冰",
    "syncStatus": "synced",
    "createdAt": "2026-06-07T09:14:27.445Z",
    "updatedAt": "2026-06-07T09:14:27.445Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780823527957-ah5nvt",
    "date": "2026-06-07",
    "category": "Transport",
    "type": "expense",
    "amount": 2.5,
    "description": "LRT to TBS",
    "syncStatus": "synced",
    "createdAt": "2026-06-07T09:12:07.957Z",
    "updatedAt": "2026-06-10T13:23:30.187Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780812212521-t9ew11",
    "date": "2026-06-06",
    "category": "Transport",
    "type": "expense",
    "amount": 5.8,
    "description": "LRT 邓紫棋演唱会",
    "syncStatus": "synced",
    "createdAt": "2026-06-07T06:03:32.521Z",
    "updatedAt": "2026-06-10T13:23:42.382Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780812166817-jtunsk",
    "date": "2026-06-07",
    "category": "Food",
    "type": "expense",
    "amount": 8.5,
    "description": "鸡饭+薏米冰",
    "syncStatus": "synced",
    "createdAt": "2026-06-07T06:02:46.817Z",
    "updatedAt": "2026-06-07T06:02:46.817Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780806054660-3cbi0i",
    "date": "2026-06-06",
    "category": "Food",
    "type": "expense",
    "amount": 22.5,
    "description": "演唱会外面食物",
    "syncStatus": "synced",
    "createdAt": "2026-06-07T04:20:54.660Z",
    "updatedAt": "2026-06-07T04:20:54.660Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780725704858-wa5b9p",
    "date": "2026-06-06",
    "category": "Food",
    "type": "expense",
    "amount": 10,
    "description": "啦啦米粉",
    "syncStatus": "synced",
    "createdAt": "2026-06-06T06:01:44.858Z",
    "updatedAt": "2026-06-06T06:01:44.858Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780725696496-0rvc7p",
    "date": "2026-06-06",
    "category": "Food",
    "type": "expense",
    "amount": 5.5,
    "description": "Mixue",
    "syncStatus": "synced",
    "createdAt": "2026-06-06T06:01:36.496Z",
    "updatedAt": "2026-06-06T06:01:36.496Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780672217402-uycyx6",
    "date": "2026-06-05",
    "category": "Transport",
    "type": "expense",
    "amount": 3.8,
    "description": "地铁",
    "syncStatus": "synced",
    "createdAt": "2026-06-05T15:10:17.402Z",
    "updatedAt": "2026-06-05T15:10:17.402Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780672198077-mrp0c2",
    "date": "2026-06-05",
    "category": "Food",
    "type": "expense",
    "amount": 22.5,
    "description": "KL 午餐晚餐",
    "syncStatus": "synced",
    "createdAt": "2026-06-05T15:09:58.077Z",
    "updatedAt": "2026-06-05T15:09:58.077Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780672166977-1c6w5p",
    "date": "2026-06-05",
    "category": "Food",
    "type": "expense",
    "amount": 1.2,
    "description": "面包",
    "syncStatus": "synced",
    "createdAt": "2026-06-05T15:09:26.977Z",
    "updatedAt": "2026-06-05T15:09:26.977Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780620777821-f36hgc",
    "date": "2026-06-04",
    "category": "Household",
    "type": "expense",
    "amount": 250,
    "description": "家用0626",
    "syncStatus": "synced",
    "createdAt": "2026-06-05T00:52:57.821Z",
    "updatedAt": "2026-06-05T00:52:57.821Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780550847375-sij39a",
    "date": "2026-06-04",
    "category": "Food",
    "type": "expense",
    "amount": 8,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-06-04T05:27:27.375Z",
    "updatedAt": "2026-06-04T05:27:27.375Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780494641953-2ejpib",
    "date": "2026-06-03",
    "category": "Food",
    "type": "expense",
    "amount": 7.5,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-06-03T13:50:41.953Z",
    "updatedAt": "2026-06-03T13:50:41.953Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780412419167-plbroj",
    "date": "2026-06-02",
    "category": "Transport",
    "type": "expense",
    "amount": 4,
    "description": "Aeon parking",
    "syncStatus": "synced",
    "createdAt": "2026-06-02T15:00:19.167Z",
    "updatedAt": "2026-06-02T15:00:19.167Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780412411223-stiako",
    "date": "2026-06-02",
    "category": "Food",
    "type": "expense",
    "amount": 57.65,
    "description": "拉面",
    "syncStatus": "synced",
    "createdAt": "2026-06-02T15:00:11.223Z",
    "updatedAt": "2026-06-02T15:00:11.223Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780412404882-cbk70y",
    "date": "2026-06-02",
    "category": "Food",
    "type": "expense",
    "amount": 12.9,
    "description": "初茶",
    "syncStatus": "synced",
    "createdAt": "2026-06-02T15:00:04.882Z",
    "updatedAt": "2026-06-02T15:00:04.882Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780327580802-ez035b",
    "date": "2026-06-01",
    "category": "Food",
    "type": "expense",
    "amount": 7.7,
    "description": "喝茶",
    "syncStatus": "synced",
    "createdAt": "2026-06-01T15:26:20.802Z",
    "updatedAt": "2026-06-01T15:26:20.802Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780140418597-69lnfu",
    "date": "2026-05-29",
    "category": "Food",
    "type": "expense",
    "amount": 5.5,
    "description": "喝茶",
    "syncStatus": "synced",
    "createdAt": "2026-05-30T11:26:58.597Z",
    "updatedAt": "2026-05-30T11:26:58.597Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780120931728-uvowzt",
    "date": "2026-06-06",
    "category": "Entertainment",
    "type": "expense",
    "amount": 250,
    "description": "邓紫棋演唱会",
    "syncStatus": "synced",
    "createdAt": "2026-05-30T06:02:11.728Z",
    "updatedAt": "2026-05-30T06:02:11.728Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1780028769668-cr0l2t",
    "date": "2026-05-29",
    "category": "Food",
    "type": "expense",
    "amount": 10,
    "description": "Mcd",
    "syncStatus": "synced",
    "createdAt": "2026-05-29T04:26:09.668Z",
    "updatedAt": "2026-05-29T04:26:09.668Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779974710971-67nr8t",
    "date": "2026-05-24",
    "category": "Food",
    "type": "expense",
    "amount": 69.9,
    "description": "和乐屋",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:25:10.971Z",
    "updatedAt": "2026-05-28T13:25:10.971Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779974701549-2qutr1",
    "date": "2026-05-23",
    "category": "Food",
    "type": "expense",
    "amount": 2,
    "description": "凉茶冰",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:25:01.549Z",
    "updatedAt": "2026-05-28T13:25:01.549Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779974692872-yk6f17",
    "date": "2026-05-23",
    "category": "Food",
    "type": "expense",
    "amount": 28.9,
    "description": "养桑拿面",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:24:52.872Z",
    "updatedAt": "2026-05-28T13:24:52.872Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779974591433-t1364f",
    "date": "2026-05-27",
    "category": "Food",
    "type": "expense",
    "amount": 13.8,
    "description": "吐司坊",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:23:11.433Z",
    "updatedAt": "2026-05-28T13:23:11.433Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779974333784-v7dk7q",
    "date": "2026-05-24",
    "category": "Other Expense",
    "type": "expense",
    "amount": 56.58,
    "description": "Agd cpc",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:18:53.784Z",
    "updatedAt": "2026-05-28T13:18:53.784Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779974014712-9lpis4",
    "date": "2026-05-01",
    "category": "Sports",
    "type": "expense",
    "amount": 138.33,
    "description": "Gym",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:13:34.712Z",
    "updatedAt": "2026-05-28T13:13:34.712Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973936739-ftzmik",
    "date": "2026-05-01",
    "category": "Food",
    "type": "expense",
    "amount": 9,
    "description": "大家好面粉粿",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:12:16.740Z",
    "updatedAt": "2026-05-28T13:12:16.740Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973918497-epos6o",
    "date": "2026-05-01",
    "category": "Other Expense",
    "type": "expense",
    "amount": 60.52,
    "description": "Agd cts",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:11:58.497Z",
    "updatedAt": "2026-05-28T13:11:58.497Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973897684-v1fz16",
    "date": "2026-05-01",
    "category": "Other Expense",
    "type": "expense",
    "amount": 18.58,
    "description": "Shopee",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:11:37.684Z",
    "updatedAt": "2026-05-28T13:11:37.684Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973885702-b1apqg",
    "date": "2026-05-02",
    "category": "Other Expense",
    "type": "expense",
    "amount": 9.5,
    "description": "7eleven dx",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:11:25.702Z",
    "updatedAt": "2026-05-28T13:11:25.702Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973868296-e8d808",
    "date": "2026-05-02",
    "category": "Food",
    "type": "expense",
    "amount": 39.2,
    "description": "The story",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:11:08.296Z",
    "updatedAt": "2026-05-28T13:11:08.296Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973859325-0zmrhj",
    "date": "2026-05-02",
    "category": "Food",
    "type": "expense",
    "amount": 22.05,
    "description": "訫 糖水",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:10:59.325Z",
    "updatedAt": "2026-05-28T13:10:59.325Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973841913-zps8zs",
    "date": "2026-05-04",
    "category": "Food",
    "type": "expense",
    "amount": 12.72,
    "description": "潮江一品",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:10:41.913Z",
    "updatedAt": "2026-05-28T13:10:41.913Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973827352-al9flh",
    "date": "2026-05-04",
    "category": "Household",
    "type": "expense",
    "amount": 250,
    "description": "052 外公",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:10:27.352Z",
    "updatedAt": "2026-05-28T13:10:27.352Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973811811-nbbuai",
    "date": "2026-05-05",
    "category": "Other Expense",
    "type": "expense",
    "amount": 21.99,
    "description": "Shopee",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:10:11.811Z",
    "updatedAt": "2026-05-28T13:10:11.811Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973798779-o2mvax",
    "date": "2026-05-05",
    "category": "Transport",
    "type": "expense",
    "amount": 40,
    "description": "Petrol",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:09:58.779Z",
    "updatedAt": "2026-05-28T13:09:58.779Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973791474-8smlap",
    "date": "2026-05-05",
    "category": "Food",
    "type": "expense",
    "amount": 9,
    "description": "Mamak",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:09:51.474Z",
    "updatedAt": "2026-05-28T13:09:51.474Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973780246-mdlntt",
    "date": "2026-05-06",
    "category": "Food",
    "type": "expense",
    "amount": 13.65,
    "description": "Mcd",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:09:40.246Z",
    "updatedAt": "2026-05-28T13:09:40.246Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973768937-296hkc",
    "date": "2026-05-06",
    "category": "Other Expense",
    "type": "expense",
    "amount": 200,
    "description": "白金",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:09:28.937Z",
    "updatedAt": "2026-05-28T13:09:28.937Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973752220-aesm4r",
    "date": "2026-05-07",
    "category": "Food",
    "type": "expense",
    "amount": 16.7,
    "description": "古文茶",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:09:12.220Z",
    "updatedAt": "2026-05-28T13:09:12.220Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973743816-5ir2m5",
    "date": "2026-05-08",
    "category": "Food",
    "type": "expense",
    "amount": 16.25,
    "description": "猫城",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:09:03.816Z",
    "updatedAt": "2026-05-28T13:09:03.816Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973734670-is4wvn",
    "date": "2026-05-09",
    "category": "Food",
    "type": "expense",
    "amount": 3,
    "description": "喝茶",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:08:54.670Z",
    "updatedAt": "2026-05-28T13:08:54.670Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973723817-r76hpr",
    "date": "2026-05-09",
    "category": "Entertainment",
    "type": "expense",
    "amount": 30.57,
    "description": "Snoomer",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:08:43.817Z",
    "updatedAt": "2026-05-28T13:08:43.817Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973707400-vw8r1v",
    "date": "2026-05-10",
    "category": "Other Expense",
    "type": "expense",
    "amount": 17,
    "description": "剪头发",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:08:27.400Z",
    "updatedAt": "2026-05-28T13:08:27.400Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973691875-xeplom",
    "date": "2026-05-10",
    "category": "Transport",
    "type": "expense",
    "amount": 50,
    "description": "Petrol",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:08:11.875Z",
    "updatedAt": "2026-05-28T13:08:11.875Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973681847-v0q5fo",
    "date": "2026-05-11",
    "category": "Food",
    "type": "expense",
    "amount": 8.5,
    "description": "杂饭",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:08:01.847Z",
    "updatedAt": "2026-05-28T13:08:01.847Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973672091-uypjxw",
    "date": "2026-05-12",
    "category": "Food",
    "type": "expense",
    "amount": 9,
    "description": "云吞面",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:07:52.091Z",
    "updatedAt": "2026-05-28T13:07:52.091Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973661978-99nyv1",
    "date": "2026-05-12",
    "category": "Food",
    "type": "expense",
    "amount": 20.8,
    "description": "千茉 甜品",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:07:41.978Z",
    "updatedAt": "2026-05-28T13:07:41.978Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973646984-vwn969",
    "date": "2026-05-13",
    "category": "Food",
    "type": "expense",
    "amount": 9,
    "description": "伊面",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:07:26.984Z",
    "updatedAt": "2026-05-28T13:07:26.984Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973635557-9oycp7",
    "date": "2026-05-14",
    "category": "Food",
    "type": "expense",
    "amount": 8,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:07:15.557Z",
    "updatedAt": "2026-05-28T13:07:15.557Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973627008-v76pmw",
    "date": "2026-05-14",
    "category": "Food",
    "type": "expense",
    "amount": 36.75,
    "description": "Sweetness甜点",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:07:07.008Z",
    "updatedAt": "2026-05-28T13:27:46.483Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973613176-r4ra2l",
    "date": "2026-05-15",
    "category": "Food",
    "type": "expense",
    "amount": 12.9,
    "description": "Mcd",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:06:53.176Z",
    "updatedAt": "2026-05-28T13:06:53.176Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973602137-xaaxkj",
    "date": "2026-05-15",
    "category": "Food",
    "type": "expense",
    "amount": 29.45,
    "description": "皇后面粉粿",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:06:42.137Z",
    "updatedAt": "2026-05-28T13:06:42.137Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973537287-laubzz",
    "date": "2026-05-16",
    "category": "Transport",
    "type": "expense",
    "amount": 5,
    "description": "Jpo parking",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:05:37.287Z",
    "updatedAt": "2026-05-28T13:05:37.287Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973526953-iq1g0h",
    "date": "2026-05-16",
    "category": "Food",
    "type": "expense",
    "amount": 59.2,
    "description": "Big Box Korean Restaurant",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:05:26.953Z",
    "updatedAt": "2026-05-28T13:05:26.953Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973511112-8imlal",
    "date": "2026-05-16",
    "category": "Transport",
    "type": "expense",
    "amount": 8.88,
    "description": "Toll",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:05:11.112Z",
    "updatedAt": "2026-05-28T13:05:11.112Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973492951-09itfs",
    "date": "2026-05-16",
    "category": "Entertainment",
    "type": "expense",
    "amount": 8,
    "description": "Cybercafe",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:04:52.951Z",
    "updatedAt": "2026-05-28T13:04:52.951Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973449825-jc5nk0",
    "date": "2026-05-16",
    "category": "Food",
    "type": "expense",
    "amount": 14.8,
    "description": "Gelato ive cream",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:04:09.825Z",
    "updatedAt": "2026-05-28T13:04:09.825Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973430820-kg9wq1",
    "date": "2026-05-16",
    "category": "Interest",
    "type": "income",
    "amount": 387.29,
    "description": "FD Interest",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:03:50.820Z",
    "updatedAt": "2026-05-28T13:03:50.820Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973399748-1rgidy",
    "date": "2026-05-16",
    "category": "Utilities",
    "type": "expense",
    "amount": 25,
    "description": "Digi",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:03:19.748Z",
    "updatedAt": "2026-05-28T13:03:19.748Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973385019-9fp0wo",
    "date": "2026-05-17",
    "category": "Entertainment",
    "type": "expense",
    "amount": 45.2,
    "description": "大嘴叭",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:03:05.019Z",
    "updatedAt": "2026-05-28T13:03:05.019Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973371047-ni6tss",
    "date": "2026-05-17",
    "category": "Food",
    "type": "expense",
    "amount": 45.6,
    "description": "六壹咖啡馆",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:02:51.047Z",
    "updatedAt": "2026-05-28T13:02:51.047Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973359002-5g1zuk",
    "date": "2026-05-17",
    "category": "Food",
    "type": "expense",
    "amount": 1,
    "description": "Mcd ice cream",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:02:39.002Z",
    "updatedAt": "2026-05-28T13:02:39.002Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973344895-dz7s1j",
    "date": "2026-05-18",
    "category": "Food",
    "type": "expense",
    "amount": 9,
    "description": "咸鱼炒饭",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:02:24.895Z",
    "updatedAt": "2026-05-28T13:02:24.895Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973329619-s6mn64",
    "date": "2026-05-19",
    "category": "Food",
    "type": "expense",
    "amount": 0.4,
    "description": "Muslim 拉面",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:02:09.619Z",
    "updatedAt": "2026-05-28T13:02:09.619Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973314681-dby1ei",
    "date": "2026-05-19",
    "category": "Other Expense",
    "type": "expense",
    "amount": 4.06,
    "description": "拼多多",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:01:54.681Z",
    "updatedAt": "2026-05-28T13:01:54.681Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973283732-38h9d0",
    "date": "2026-05-19",
    "category": "Other Expense",
    "type": "expense",
    "amount": 63.47,
    "description": "淘宝 浴衣",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:01:23.732Z",
    "updatedAt": "2026-05-28T13:01:23.732Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973260543-gklppz",
    "date": "2026-05-20",
    "category": "Transport",
    "type": "expense",
    "amount": 50,
    "description": "Petrol",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:01:00.543Z",
    "updatedAt": "2026-05-28T13:01:00.543Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779973251786-9b09cj",
    "date": "2026-05-20",
    "category": "Food",
    "type": "expense",
    "amount": 7.5,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T13:00:51.786Z",
    "updatedAt": "2026-05-28T13:00:51.786Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779972806665-eoajx8",
    "date": "2026-05-26",
    "category": "Insurance",
    "type": "expense",
    "amount": 240,
    "description": "0526 GE",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T12:53:26.665Z",
    "updatedAt": "2026-05-28T12:53:26.665Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779972769063-27kpj9",
    "date": "2026-05-25",
    "category": "Travel Savings",
    "type": "expense",
    "amount": 300,
    "description": "526",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T12:52:49.063Z",
    "updatedAt": "2026-05-28T12:52:49.063Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779972688258-kn0nfx",
    "date": "2026-05-28",
    "category": "Food",
    "type": "expense",
    "amount": 8.5,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-05-28T12:51:28.259Z",
    "updatedAt": "2026-05-28T12:51:28.259Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779891696488-3s27uv",
    "date": "2026-05-27",
    "category": "Food",
    "type": "expense",
    "amount": 88.15,
    "description": "Itaewon korean bbq",
    "syncStatus": "synced",
    "createdAt": "2026-05-27T14:21:36.488Z",
    "updatedAt": "2026-05-27T14:21:36.488Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779806044489-87i97h",
    "date": "2026-06-05",
    "category": "Transport",
    "type": "expense",
    "amount": 82.8,
    "description": "Larkin to TBS",
    "syncStatus": "synced",
    "createdAt": "2026-05-26T14:34:04.489Z",
    "updatedAt": "2026-05-28T13:17:05.249Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779806020179-a88jim",
    "date": "2026-06-06",
    "category": "Transport",
    "type": "expense",
    "amount": 42,
    "description": "TBS To Larkin",
    "syncStatus": "synced",
    "createdAt": "2026-05-26T14:33:40.179Z",
    "updatedAt": "2026-06-03T14:59:24.388Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779805987658-jscffs",
    "date": "2026-05-26",
    "category": "Food",
    "type": "expense",
    "amount": 8,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-05-26T14:33:07.658Z",
    "updatedAt": "2026-05-26T14:33:07.658Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779805980753-qh6tpx",
    "date": "2026-05-25",
    "category": "Transport",
    "type": "expense",
    "amount": 6,
    "description": "Toppen Parking",
    "syncStatus": "synced",
    "createdAt": "2026-05-26T14:33:00.753Z",
    "updatedAt": "2026-05-26T14:33:00.753Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779805971579-0rdqf8",
    "date": "2026-05-25",
    "category": "Food",
    "type": "expense",
    "amount": 23.6,
    "description": "杨国福麻辣香锅",
    "syncStatus": "synced",
    "createdAt": "2026-05-26T14:32:51.579Z",
    "updatedAt": "2026-05-28T13:23:45.063Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779805956434-rc48n9",
    "date": "2026-05-25",
    "category": "Food",
    "type": "expense",
    "amount": 14.8,
    "description": "士林鸡扒",
    "syncStatus": "synced",
    "createdAt": "2026-05-26T14:32:36.434Z",
    "updatedAt": "2026-05-26T14:32:36.434Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779805942658-9blb7o",
    "date": "2026-05-25",
    "category": "Food",
    "type": "expense",
    "amount": 12.9,
    "description": "Auntea Jenny",
    "syncStatus": "synced",
    "createdAt": "2026-05-26T14:32:22.658Z",
    "updatedAt": "2026-05-26T14:32:22.658Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779678803099-lmt8tk",
    "date": "2026-05-25",
    "category": "Salary",
    "type": "income",
    "amount": 3179.15,
    "description": "0526 Salary",
    "syncStatus": "synced",
    "createdAt": "2026-05-25T03:13:23.099Z",
    "updatedAt": "2026-05-25T03:13:23.099Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779636505461-wkdmfi",
    "date": "2026-05-24",
    "category": "Transport",
    "type": "expense",
    "amount": 50,
    "description": "Petrol",
    "syncStatus": "synced",
    "createdAt": "2026-05-24T15:28:25.461Z",
    "updatedAt": "2026-05-24T15:28:25.461Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779591563629-d3bpm2",
    "date": "2026-05-25",
    "category": "Entertainment",
    "type": "expense",
    "amount": 19,
    "description": "Colony movie",
    "syncStatus": "synced",
    "createdAt": "2026-05-24T02:59:23.629Z",
    "updatedAt": "2026-05-24T02:59:23.629Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779550981762-kjm6ey",
    "date": "2026-05-21",
    "category": "Food",
    "type": "expense",
    "amount": 14.9,
    "description": "逗工厂",
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:43:01.762Z",
    "updatedAt": "2026-05-23T15:43:01.762Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779550857994-gtesiv",
    "date": "2026-05-22",
    "category": "Food",
    "type": "expense",
    "amount": 2,
    "description": "薏米",
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:40:57.994Z",
    "updatedAt": "2026-05-23T15:40:57.994Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779550296075-c75exa",
    "date": "2026-05-23",
    "category": "Travel",
    "type": "expense",
    "amount": 27.56,
    "description": "Parking JBCC",
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:31:36.075Z",
    "updatedAt": "2026-05-23T15:31:36.075Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779550233981-rbisgh",
    "date": "2026-05-23",
    "category": "Travel",
    "type": "expense",
    "amount": 5,
    "description": "Ticket to Newton Ciscus SG",
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:30:33.981Z",
    "updatedAt": "2026-05-23T15:30:33.981Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779550220364-khs4n3",
    "date": "2026-05-23",
    "category": "Travel",
    "type": "expense",
    "amount": 224.15,
    "description": "USS Ticket",
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:30:20.364Z",
    "updatedAt": "2026-05-23T15:30:20.364Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779463703083-qvikcf",
    "date": "2026-05-22",
    "category": "Interest",
    "type": "income",
    "amount": 211.25,
    "description": "FD Interest",
    "syncStatus": "synced",
    "createdAt": "2026-05-22T15:28:23.083Z",
    "updatedAt": "2026-05-22T15:28:23.083Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779463261033-w0birt",
    "date": "2026-05-22",
    "category": "Other Expense",
    "type": "expense",
    "amount": 6.9,
    "description": "雨衣",
    "syncStatus": "synced",
    "createdAt": "2026-05-22T15:21:01.033Z",
    "updatedAt": "2026-05-28T13:06:23.717Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779463253024-ddvza5",
    "date": "2026-05-22",
    "category": "Food",
    "type": "expense",
    "amount": 15,
    "description": "Ninetea",
    "syncStatus": "synced",
    "createdAt": "2026-05-22T15:20:53.024Z",
    "updatedAt": "2026-05-22T15:20:53.024Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779463241346-gg8z8p",
    "date": "2026-05-22",
    "category": "Food",
    "type": "expense",
    "amount": 10,
    "description": "Nasi lemak",
    "syncStatus": "synced",
    "createdAt": "2026-05-22T15:20:41.346Z",
    "updatedAt": "2026-05-22T15:20:41.346Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779463234526-vl6zsc",
    "date": "2026-05-22",
    "category": "Food",
    "type": "expense",
    "amount": 8.8,
    "description": "Mamak",
    "syncStatus": "synced",
    "createdAt": "2026-05-22T15:20:34.526Z",
    "updatedAt": "2026-05-22T15:20:34.526Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "tx-1779336830451-b5n2q7",
    "date": "2026-05-21",
    "category": "Food",
    "type": "expense",
    "amount": 7.5,
    "description": "菜饭",
    "syncStatus": "synced",
    "createdAt": "2026-05-21T04:13:50.451Z",
    "updatedAt": "2026-05-21T04:13:50.451Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  }
];

export const seedBudgets: Budget[] = [
  {
    "id": "budget-1782055963996-et6egw",
    "month": "2026-06",
    "category": "Food",
    "amount": 300,
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:43.996Z",
    "updatedAt": "2026-06-21T15:32:43.996Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1782055963996-spsqb9",
    "month": "2026-06",
    "category": "Transport",
    "amount": 300,
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:43.996Z",
    "updatedAt": "2026-06-21T15:32:43.996Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1782055963995-p28bun",
    "month": "2026-06",
    "category": "Utilities",
    "amount": 25,
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:43.995Z",
    "updatedAt": "2026-06-21T15:32:43.995Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1782055963994-rkyld4",
    "month": "2026-06",
    "category": "Insurance",
    "amount": 240,
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:43.994Z",
    "updatedAt": "2026-06-21T15:32:43.994Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1782055963993-do5i2x",
    "month": "2026-06",
    "category": "Entertainment",
    "amount": 150,
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:43.993Z",
    "updatedAt": "2026-06-21T15:32:43.993Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1782055963991-gfcvcx",
    "month": "2026-06",
    "category": "Household",
    "amount": 250,
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:43.991Z",
    "updatedAt": "2026-06-21T15:32:43.991Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1782055963985-15pdvq",
    "month": "2026-06",
    "category": "Sports",
    "amount": 150,
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:43.985Z",
    "updatedAt": "2026-06-21T15:32:43.985Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1782055963981-f3if9a",
    "month": "2026-06",
    "category": "Other Expense",
    "amount": 125,
    "syncStatus": "synced",
    "createdAt": "2026-06-21T15:32:43.981Z",
    "updatedAt": "2026-06-21T15:32:43.981Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550464343-gf1qbw",
    "month": "2026-05",
    "category": "Other Expense",
    "amount": 125,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:34:24.343Z",
    "updatedAt": "2026-05-23T15:34:24.343Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550456809-20vvoe",
    "month": "2026-05",
    "category": "Sports",
    "amount": 150,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:34:16.809Z",
    "updatedAt": "2026-05-23T15:34:16.809Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550396617-zsyo5e",
    "month": "2026-05",
    "category": "Travel Savings",
    "amount": 300,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:33:16.617Z",
    "updatedAt": "2026-05-23T15:33:16.617Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550383869-kbp223",
    "month": "2026-05",
    "category": "Household",
    "amount": 250,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:33:03.869Z",
    "updatedAt": "2026-05-23T15:33:03.869Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550343705-mnzy2w",
    "month": "2026-05",
    "category": "Entertainment",
    "amount": 150,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:32:23.705Z",
    "updatedAt": "2026-05-23T15:32:23.705Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550331866-ppj2ez",
    "month": "2026-05",
    "category": "Insurance",
    "amount": 240,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:32:11.866Z",
    "updatedAt": "2026-05-23T15:32:11.866Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550328042-iojho4",
    "month": "2026-05",
    "category": "Utilities",
    "amount": 25,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:32:08.042Z",
    "updatedAt": "2026-05-23T15:32:08.042Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550323342-qtwek1",
    "month": "2026-05",
    "category": "Transport",
    "amount": 300,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:32:03.342Z",
    "updatedAt": "2026-05-23T15:32:03.342Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  },
  {
    "id": "budget-1779550319902-1n2hyo",
    "month": "2026-05",
    "category": "Food",
    "amount": 300,
    "syncStatus": "synced",
    "createdAt": "2026-05-23T15:31:59.902Z",
    "updatedAt": "2026-05-23T15:31:59.902Z",
    "lastSyncedAt": "2026-07-04T14:50:25.544Z"
  }
];

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set) => ({
      selectedMonth: currentMonth,
      transactions: seedTransactions,
      budgets: seedBudgets,
      investments: [],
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
      addInvestment: (draft) =>
        set((state) => {
          const mutationAt = getTimestamp();
          return {
            investments: [
              createPendingInvestment({ 
                id: createId("inv"), 
                history: [{ date: draft.date, value: draft.currentValue }],
                ...draft 
              }),
              ...state.investments
            ],
            syncState: {
              ...state.syncState,
              lastLocalMutationAt: mutationAt
            }
          };
        }),
      updateInvestment: (id, draft) =>
        set((state) => {
          const mutationAt = getTimestamp();
          return {
            investments: state.investments.map((investment) => {
              if (investment.id === id) {
                let newHistory = investment.history || [{ date: investment.date, value: investment.initialValue }];
                if (draft.currentValue !== undefined && draft.currentValue !== investment.currentValue) {
                  newHistory = [...newHistory, { date: getCurrentDateISO(), value: draft.currentValue }];
                }
                return {
                    ...investment,
                    ...draft,
                    history: newHistory,
                    syncStatus: "pending",
                    updatedAt: mutationAt,
                    lastSyncedAt: undefined
                };
              }
              return investment;
            }),
            syncState: {
              ...state.syncState,
              lastLocalMutationAt: mutationAt
            }
          };
        }),
      deleteInvestment: (id) =>
        set((state) => ({
          investments: state.investments.filter((investment) => investment.id !== id),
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
      markInvestmentsSynced: (ids, syncedAt = getTimestamp()) =>
        set((state) => ({
          investments: state.investments.map((investment) =>
            ids.includes(investment.id)
              ? {
                  ...investment,
                  syncStatus: "synced",
                  lastSyncedAt: syncedAt,
                  updatedAt: investment.updatedAt
                }
              : investment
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
      markInvestmentsFailed: (ids) =>
        set((state) => ({
          investments: state.investments.map((investment) =>
            ids.includes(investment.id)
              ? {
                  ...investment,
                  syncStatus: "failed"
                }
              : investment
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
      version: 4,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        const state = (persistedState ?? {}) as PersistedFinanceState;

        switch (version) {
          case 1:
          case 2:
          case 3:
          default:
            break;
        }

        return {
          ...state,
          transactions: (state.transactions ?? seedTransactions).map(normalizeTransaction),
          budgets: (state.budgets ?? seedBudgets).map(normalizeBudget),
          investments: (state.investments ?? []).map(normalizeInvestment),
          customCategories: state.customCategories ?? [],
          syncState: {
            ...createSyncState(),
            ...state.syncState,
            syncInProgress: false,
            lastSyncError: undefined
          }
        };
      }
    }
  )
);
