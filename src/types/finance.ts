export type TransactionType = "income" | "expense";
export type SyncStatus = "pending" | "synced" | "failed";

export type SyncEntityMetadata = {
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt?: string;
};

export type Transaction = SyncEntityMetadata & {
  id: string;
  date: string;
  amount: number;
  category: string;
  type: TransactionType;
  description?: string;
};

export type Budget = SyncEntityMetadata & {
  id: string;
  month: string;
  category: string;
  amount: number;
};

export type SyncState = {
  googleConnected: boolean;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  lastSyncAt?: string;
  lastSyncError?: string;
  syncInProgress: boolean;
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
