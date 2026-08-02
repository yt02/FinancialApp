export type TransactionType = "income" | "expense";

export type CategoryShape = "circle" | "rounded" | "squircle" | "diamond";

export type CustomCategory = {
  id: string;
  name: string;
  icon: string;
  color: string;
  shape: CategoryShape;
  type: TransactionType;
};
export type SyncStatus = "pending" | "synced" | "failed";
export type SyncRunMode = "all_unsynced" | "failed_only";
export type SyncRunStatus = "success" | "partial" | "failed" | "noop";

export type SyncEntityMetadata = {
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt?: string;
};

export type SyncHistoryEntry = {
  id: string;
  mode: SyncRunMode;
  status: SyncRunStatus;
  startedAt: string;
  finishedAt: string;
  transactionsAttempted: number;
  budgetsAttempted: number;
  transactionsExported: number;
  budgetsExported: number;
  /** Stale rows removed from the Transactions sheet because they were deleted locally */
  transactionsDeleted?: number;
  /** Stale rows removed from the Budgets sheet because they were deleted locally */
  budgetsDeleted?: number;
  message?: string;
};

export type Transaction = SyncEntityMetadata & {
  id: string;
  date: string;
  amount: number;
  category: string;
  type: TransactionType;
  description?: string;
};

export type ReceiptItem = {
  name: string;
  price: number;
};

export type Budget = SyncEntityMetadata & {
  id: string;
  month: string;
  category: string;
  amount: number;
};

export type InvestmentHistoryEntry = {
  date: string;
  value: number;
};

export type Investment = SyncEntityMetadata & {
  id: string;
  date: string;
  name: string;
  initialValue: number;
  currentValue: number;
  history?: InvestmentHistoryEntry[];
  description?: string;
};

export type SyncState = {
  googleConnected: boolean;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  lastSyncAt?: string;
  lastSyncError?: string;
  lastSyncMode?: SyncRunMode;
  lastSyncStatus?: SyncRunStatus;
  lastLocalMutationAt?: string;
  syncInProgress: boolean;
  syncHistory: SyncHistoryEntry[];
};

export type KPIData = {
  totalIncome: number;
  totalExpense: number;
  savings: number;
  savingsRate: number;
};

export type CategorySpend = {
  category: string;
  amount: number;
  share: number;
};

export type MonthlySummary = KPIData & {
  month: string;
};

export type BudgetStatus = {
  budgetId: string;
  month: string;
  category: string;
  budget: number;
  actual: number;
  remaining: number;
  isOverBudget: boolean;
};

export type InsightData = {
  topSpendingCategory: string | null;
  remainingBudget: number;
  overBudgetCategories: string[];
  overallStatus: "Healthy" | "Overspending";
};
