import { useCallback, useMemo, useState } from "react";

import { useFinanceStore } from "../store/useFinanceStore";
import {
  clearFinanceInsightsCache,
  createFinanceInsightPayload,
  getFinanceInsights,
  type FinanceInsightResult
} from "../services/financeInsights";
import {
  getBudgetStatuses,
  getCategorySpend,
  getMonthlySummaries
} from "../utils/finance";

export type InsightStatus = "idle" | "loading" | "success" | "error";

/**
 * Provides AI finance insights on-demand (opt-in), not automatically on mount.
 *
 * Why: Gemini API calls consume quota and add latency on every visit to the
 * Summary screen. Calling only when the user explicitly requests it:
 *   1. Reduces wasted API calls when the user just glances at the screen.
 *   2. Makes the cost of the call transparent (button tap = network request).
 *   3. Lets the user decide whether stale cached data is acceptable.
 *
 * Usage:
 *   const { data, status, error, generate, refresh } = useFinanceInsights();
 *   // "Generate Insights" button → generate()
 *   // "Refresh" button (when data exists) → refresh()
 */
export function useFinanceInsights() {
  const { transactions, budgets, investments, selectedMonth } = useFinanceStore();
  const [data, setData] = useState<FinanceInsightResult | null>(null);
  const [status, setStatus] = useState<InsightStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const payload = useMemo(
    () =>
      createFinanceInsightPayload({
        selectedMonth,
        monthlySummaries: getMonthlySummaries(transactions, investments),
        currentMonthBudgetStatuses: getBudgetStatuses(budgets, transactions, selectedMonth),
        currentMonthCategorySpend: getCategorySpend(transactions, selectedMonth),
        budgets
      }),
    [budgets, selectedMonth, transactions, investments]
  );

  const run = useCallback(
    async (bust: boolean) => {
      if (status === "loading") return;

      if (bust) {
        clearFinanceInsightsCache();
      }

      setStatus("loading");
      setError(null);

      try {
        const result = await getFinanceInsights(payload);
        setData(result);
        setStatus("success");
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to generate AI finance insights.");
        setStatus("error");
      }
    },
    [payload, status]
  );

  /** Fetch insights for the first time (uses cache if available). */
  const generate = useCallback(() => run(false), [run]);

  /** Force a fresh Gemini call, bypassing the local cache. */
  const refresh = useCallback(() => run(true), [run]);

  return {
    data,
    /** @deprecated Use `status` instead — kept for backward compat. */
    isLoading: status === "loading",
    status,
    error,
    generate,
    refresh
  };
}
