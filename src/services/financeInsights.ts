import { Budget, BudgetStatus, MonthlySummary } from "../types/finance";
import { getCurrentDateISO } from "../utils/date";
import {
  callGeminiApi,
  extractGeminiText,
  extractJsonObject,
  getGeminiModel,
  GeminiRequestError,
  stripCodeFences
} from "./geminiClient";

type ParsedInsightPayload = {
  summary_text?: unknown;
  analytics_insights?: unknown;
  warnings?: unknown;
};

export type FinanceInsightResult = {
  summaryText: string;
  analyticsInsights: string[];
  warnings: string[];
  rawResponse: string;
};

export type FinanceInsightPayload = {
  selectedMonth: string;
  generatedAt: string;
  monthlySummaries: MonthlySummary[];
  currentMonthBudgetStatuses: BudgetStatus[];
  currentMonthCategorySpend: Array<{
    category: string;
    amount: number;
    share: number;
  }>;
  currentMonthOverview: {
    totalBudgeted: number;
    totalRemainingBudget: number;
    overBudgetCategories: string[];
    topSpendingCategory: string | null;
  };
  budgetsTracked: number;
  recentBudgets: Array<Pick<Budget, "month" | "category" | "amount">>;
};

export class FinanceInsightError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FinanceInsightError";
  }
}

type CacheEntry = {
  promise: Promise<FinanceInsightResult>;
  expiresAt: number;
};

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_CACHE_ENTRIES = 10;
const cache = new Map<string, CacheEntry>();

function pruneCache() {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now >= entry.expiresAt) {
      cache.delete(key);
    }
  }
  // If still over limit, evict the oldest insertion (Map preserves order).
  while (cache.size > MAX_CACHE_ENTRIES) {
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) {
      cache.delete(firstKey);
    }
  }
}

export function parseFinanceInsightResponse(rawText: string): FinanceInsightResult {
  const jsonText = extractJsonObject(
    stripCodeFences(rawText),
    "Gemini did not return a JSON object for the finance insights."
  );
  const parsed = JSON.parse(jsonText) as ParsedInsightPayload;

  const summaryText = normalizeSummary(parsed.summary_text);
  const analyticsInsights = normalizeStringList(parsed.analytics_insights, 2);
  const warnings = normalizeStringList(parsed.warnings, 0);

  return {
    summaryText,
    analyticsInsights,
    warnings,
    rawResponse: rawText.trim()
  };
}

export async function getFinanceInsights(payload: FinanceInsightPayload): Promise<FinanceInsightResult> {
  const cacheKey = JSON.stringify(payload);

  pruneCache();

  const cached = cache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.promise;
  }

  const request = fetchFinanceInsights(payload);
  cache.set(cacheKey, { promise: request, expiresAt: Date.now() + CACHE_TTL_MS });

  try {
    return await request;
  } catch (error) {
    cache.delete(cacheKey);
    throw error;
  }
}

export function clearFinanceInsightsCache() {
  cache.clear();
}

export function createFinanceInsightPayload(params: {
  selectedMonth: string;
  monthlySummaries: MonthlySummary[];
  currentMonthBudgetStatuses: BudgetStatus[];
  currentMonthCategorySpend: Array<{
    category: string;
    amount: number;
    share: number;
  }>;
  budgets: Budget[];
}): FinanceInsightPayload {
  const totalBudgeted = params.currentMonthBudgetStatuses.reduce((sum, item) => sum + item.budget, 0);
  const totalRemainingBudget = params.currentMonthBudgetStatuses.reduce(
    (sum, item) => sum + item.remaining,
    0
  );

  return {
    selectedMonth: params.selectedMonth,
    generatedAt: getCurrentDateISO(),
    monthlySummaries: params.monthlySummaries.slice(-12),
    currentMonthBudgetStatuses: params.currentMonthBudgetStatuses,
    currentMonthCategorySpend: params.currentMonthCategorySpend.slice(0, 6),
    currentMonthOverview: {
      totalBudgeted,
      totalRemainingBudget,
      overBudgetCategories: params.currentMonthBudgetStatuses
        .filter((item) => item.isOverBudget)
        .map((item) => item.category),
      topSpendingCategory: params.currentMonthCategorySpend[0]?.category ?? null
    },
    budgetsTracked: params.budgets.length,
    recentBudgets: params.budgets.slice(0, 8).map((budget) => ({
      month: budget.month,
      category: budget.category,
      amount: budget.amount
    }))
  };
}

async function fetchFinanceInsights(payload: FinanceInsightPayload): Promise<FinanceInsightResult> {
  const model = getGeminiModel();

  let data;
  try {
    data = await callGeminiApi(
      model,
      {
        contents: [
          {
            parts: [
              {
                text: [
                  "You are a personal finance analyst.",
                  "Review the provided structured finance data and return ONLY raw JSON.",
                  "The JSON must contain these keys: summary_text, analytics_insights, warnings.",
                  "summary_text must be a concise 2-4 sentence monthly summary.",
                  "analytics_insights must be an array of 3 to 5 short observations grounded in the data.",
                  "warnings must be an array of short risk notes. Use an empty array if there are no warnings.",
                  "Do not include markdown, code fences, or commentary outside the JSON."
                ].join(" ")
              },
              {
                text: JSON.stringify(payload)
              }
            ]
          }
        ]
      },
      "Finance insights"
    );
  } catch (error: unknown) {
    if (error instanceof GeminiRequestError) {
      throw new FinanceInsightError(error.message);
    }
    throw error;
  }

  const aiText = extractGeminiText(data);
  if (!aiText) {
    throw new FinanceInsightError("Gemini returned an empty insights response.");
  }

  try {
    return parseFinanceInsightResponse(aiText);
  } catch (error) {
    if (error instanceof FinanceInsightError) {
      throw error;
    }
    if (error instanceof SyntaxError) {
      throw new FinanceInsightError("Gemini returned invalid JSON for the finance insights.");
    }
    throw new FinanceInsightError("Could not understand Gemini's finance insight response.");
  }
}

function normalizeSummary(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    throw new FinanceInsightError("Gemini did not provide a valid finance summary.");
  }
  return value.trim();
}

function normalizeStringList(value: unknown, minItems: number) {
  if (!Array.isArray(value)) {
    if (minItems === 0) {
      return [];
    }
    throw new FinanceInsightError("Gemini did not provide a valid insights list.");
  }

  const normalized = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);

  if (normalized.length < minItems) {
    throw new FinanceInsightError("Gemini did not provide enough finance insights.");
  }

  return normalized;
}
