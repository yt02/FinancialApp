import {
  Budget,
  BudgetStatus,
  CategorySpend,
  InsightData,
  KPIData,
  MonthlySummary,
  Transaction
} from "../types/finance";
import { compareMonthAsc, getMonthKey } from "./date";

export function formatCurrency(amount: number) {
  const absolute = Math.abs(amount).toFixed(2);
  const prefix = amount < 0 ? "-RM " : "RM ";
  return `${prefix}${absolute}`;
}

export function percentageLabel(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export function getKpis(transactions: Transaction[], month?: string): KPIData {
  const filtered = month
    ? transactions.filter((transaction) => getMonthKey(transaction.date) === month)
    : transactions;
  const totalIncome = filtered
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const totalExpense = filtered
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const savings = totalIncome - totalExpense;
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
  month: string
): InsightData {
  const kpis = getKpis(transactions, month);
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

export function getMonthlySummaries(transactions: Transaction[]): MonthlySummary[] {
  const months = Array.from(new Set(transactions.map((transaction) => getMonthKey(transaction.date))))
    .sort(compareMonthAsc);

  return months.map((month) => ({
    month,
    ...getKpis(transactions, month)
  }));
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
