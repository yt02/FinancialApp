import {
  Budget,
  BudgetStatus,
  CategorySpend,
  InsightData,
  Investment,
  KPIData,
  MonthlySummary,
  Transaction
} from "../types/finance";
import { addDaysISO, compareMonthAsc, getMonthKey, getWeekKey } from "./date";

export type WeeklySummary = KPIData & {
  weekKey: string;
};

export type DailyBreakdown = {
  date: string;
  income: number;
  expense: number;
};

export function formatCurrency(amount: number) {
  const absolute = Math.abs(amount).toFixed(2);
  const prefix = amount < 0 ? "-RM " : "RM ";
  return `${prefix}${absolute}`;
}

export function percentageLabel(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export function getKpis(transactions: Transaction[], investments: Investment[] = [], month?: string): KPIData {
  const filtered = month
    ? transactions.filter((transaction) => getMonthKey(transaction.date) === month)
    : transactions;
  const totalIncome = filtered
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const totalExpense = filtered
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const filteredInvestments = month
    ? investments.filter((inv) => getMonthKey(inv.date) === month)
    : investments;
  const totalInvestedInitial = filteredInvestments.reduce((sum, inv) => sum + inv.initialValue, 0);

  const savings = totalIncome - totalExpense - totalInvestedInitial;
  const savingsRate = totalIncome > 0 ? savings / totalIncome : 0;

  return { totalIncome, totalExpense, savings, savingsRate };
}

export function getCategorySpend(transactions: Transaction[], month: string): CategorySpend[] {
  const monthlyExpenses = transactions.filter(
    (transaction) =>
      transaction.type === "expense" && getMonthKey(transaction.date) === month
  );
  const totalExpense = monthlyExpenses.reduce((sum, transaction) => sum + transaction.amount, 0);
  const totals = new Map<string, number>();

  monthlyExpenses.forEach((transaction) => {
    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
  });

  return Array.from(totals.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      share: totalExpense > 0 ? amount / totalExpense : 0
    }))
    .sort((left, right) => right.amount - left.amount);
}

export function getBudgetStatuses(
  budgets: Budget[],
  transactions: Transaction[],
  month: string
): BudgetStatus[] {
  const monthlyExpenses = transactions.filter(
    (transaction) =>
      transaction.type === "expense" && getMonthKey(transaction.date) === month
  );

  return budgets
    .filter((budget) => budget.month === month)
    .map((budget) => {
      const actual = monthlyExpenses
        .filter((transaction) => transaction.category === budget.category)
        .reduce((sum, transaction) => sum + transaction.amount, 0);
      const remaining = budget.amount - actual;

      return {
        budgetId: budget.id,
        month: budget.month,
        category: budget.category,
        budget: budget.amount,
        actual,
        remaining,
        isOverBudget: remaining < 0
      };
    })
    .sort((left, right) => left.remaining - right.remaining);
}

export function getInsightData(
  transactions: Transaction[],
  budgets: Budget[],
  investments: Investment[],
  month: string
): InsightData {
  const kpis = getKpis(transactions, investments, month);
  const categorySpend = getCategorySpend(transactions, month);
  const budgetStatuses = getBudgetStatuses(budgets, transactions, month);

  return {
    topSpendingCategory: categorySpend[0]?.category ?? null,
    remainingBudget: budgetStatuses.reduce((sum, item) => sum + item.remaining, 0),
    overBudgetCategories: budgetStatuses
      .filter((item) => item.isOverBudget)
      .map((item) => item.category),
    overallStatus: kpis.savings < 0 ? "Overspending" : "Healthy"
  };
}

export function getMonthlySummaries(transactions: Transaction[], investments: Investment[] = []): MonthlySummary[] {
  const months = Array.from(
    new Set([
      ...transactions.map((transaction) => getMonthKey(transaction.date)),
      ...investments.map((inv) => getMonthKey(inv.date))
    ])
  ).sort(compareMonthAsc);

  return months.map((month) => ({
    month,
    ...getKpis(transactions, investments, month)
  }));
}

export function getWeeklyKpis(transactions: Transaction[], investments: Investment[] = [], weekKey: string): KPIData {
  const filtered = transactions.filter(
    (transaction) => getWeekKey(transaction.date) === weekKey
  );
  const totalIncome = filtered
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const totalExpense = filtered
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const filteredInvestments = investments.filter(
    (inv) => getWeekKey(inv.date) === weekKey
  );
  const totalInvestedInitial = filteredInvestments.reduce((sum, inv) => sum + inv.initialValue, 0);

  const savings = totalIncome - totalExpense - totalInvestedInitial;
  const savingsRate = totalIncome > 0 ? savings / totalIncome : 0;

  return { totalIncome, totalExpense, savings, savingsRate };
}

export function getWeeklySummaries(transactions: Transaction[], investments: Investment[] = []): WeeklySummary[] {
  const weeks = Array.from(
    new Set([
      ...transactions.map((transaction) => getWeekKey(transaction.date)),
      ...investments.map((inv) => getWeekKey(inv.date))
    ])
  ).sort();

  return weeks.map((weekKey) => ({
    weekKey,
    ...getWeeklyKpis(transactions, investments, weekKey)
  }));
}

export function getDailyBreakdown(transactions: Transaction[], weekKey: string): DailyBreakdown[] {
  const days: DailyBreakdown[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const date = addDaysISO(weekKey, offset);
    const dayTransactions = transactions.filter((transaction) => transaction.date === date);
    const income = dayTransactions
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const expense = dayTransactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    days.push({ date, income, expense });
  }
  return days;
}

export function getTrendSeries(
  summaries: MonthlySummary[],
  key: keyof Pick<MonthlySummary, "totalExpense" | "savings" | "savingsRate">
) {
  return summaries.map((summary) => ({
    label: summary.month.slice(5),
    value: summary[key] as number
  }));
}

export type AnalyticsRange = "3M" | "6M" | "12M" | "ALL";

export function filterSummariesByRange(
  summaries: MonthlySummary[],
  range: AnalyticsRange
): MonthlySummary[] {
  if (range === "ALL" || summaries.length === 0) {
    return summaries;
  }
  const count = range === "3M" ? 3 : range === "6M" ? 6 : 12;
  return summaries.slice(-count);
}

export type PeriodKpis = {
  avgIncome: number;
  avgExpense: number;
  avgSavings: number;
  avgSavingsRate: number;
  bestMonth: MonthlySummary | null;
  worstMonth: MonthlySummary | null;
  totalExpense: number;
  totalIncome: number;
  expenseDelta: number;
  savingsDelta: number;
};

export function getPeriodKpis(
  current: MonthlySummary[],
  previous: MonthlySummary[]
): PeriodKpis {
  const count = Math.max(current.length, 1);
  const totalIncome = current.reduce((sum, item) => sum + item.totalIncome, 0);
  const totalExpense = current.reduce((sum, item) => sum + item.totalExpense, 0);
  const totalSavings = current.reduce((sum, item) => sum + item.savings, 0);
  const avgIncome = totalIncome / count;
  const avgExpense = totalExpense / count;
  const avgSavings = totalSavings / count;
  const avgSavingsRate = avgIncome > 0 ? avgSavings / avgIncome : 0;

  const ranked = [...current].sort((a, b) => b.savings - a.savings);
  const bestMonth = ranked[0] ?? null;
  const worstMonth = ranked[ranked.length - 1] ?? null;

  const prevCount = Math.max(previous.length, 1);
  const prevExpense = previous.reduce((sum, item) => sum + item.totalExpense, 0) / prevCount;
  const prevSavings = previous.reduce((sum, item) => sum + item.savings, 0) / prevCount;

  const expenseDelta = previous.length && prevExpense !== 0 ? (avgExpense - prevExpense) / prevExpense : 0;
  const savingsDelta = previous.length && prevSavings !== 0 ? (avgSavings - prevSavings) / Math.abs(prevSavings) : 0;

  return {
    avgIncome,
    avgExpense,
    avgSavings,
    avgSavingsRate,
    bestMonth,
    worstMonth,
    totalExpense,
    totalIncome,
    expenseDelta,
    savingsDelta
  };
}

export type IncomeExpenseBar = {
  label: string;
  income: number;
  expense: number;
};

export function getIncomeExpenseBarSeries(summaries: MonthlySummary[]): IncomeExpenseBar[] {
  return summaries.map((summary) => ({
    label: summary.month.slice(5),
    income: summary.totalIncome,
    expense: summary.totalExpense
  }));
}

export function getTopCategoriesInRange(
  transactions: Transaction[],
  months: string[],
  limit = 5
): CategorySpend[] {
  if (months.length === 0) {
    return [];
  }
  const monthSet = new Set(months);
  const filtered = transactions.filter(
    (transaction) =>
      transaction.type === "expense" && monthSet.has(getMonthKey(transaction.date))
  );
  const total = filtered.reduce((sum, transaction) => sum + transaction.amount, 0);
  const totals = new Map<string, number>();

  filtered.forEach((transaction) => {
    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
  });

  return Array.from(totals.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      share: total > 0 ? amount / total : 0
    }))
    .sort((left, right) => right.amount - left.amount)
    .slice(0, limit);
}
