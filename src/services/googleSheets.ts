import { Budget, Investment, MonthlySummary, Transaction } from "../types/finance";
import { getCategorySpend, getKpis, getMonthlySummaries } from "../utils/finance";
import { getMonthKey } from "../utils/date";

const SHEETS_API_BASE_URL = "https://sheets.googleapis.com/v4/spreadsheets";
const TRANSACTIONS_SHEET_NAME = "Transactions";
const BUDGETS_SHEET_NAME = "Budgets";
const INVESTMENTS_SHEET_NAME = "Investments";
const SUMMARY_SHEET_NAME = "Summary";
const SYNC_LOG_SHEET_NAME = "Sync Log";
const LEGACY_METADATA_SHEET_NAME = "Metadata";
const DEFAULT_APPEND_CHUNK_SIZE = 200;
const MAX_RETRY_ATTEMPTS = 4;
const BASE_RETRY_DELAY_MS = 500;

const CURRENCY_FORMAT_PATTERN = "\"RM\" #,##0.00;[Red]\"RM\" -#,##0.00";
const DATE_FORMAT_PATTERN = "yyyy-mm-dd";
const DATETIME_FORMAT_PATTERN = "yyyy-mm-dd hh:mm";

const TRANSACTIONS_HEADERS = [
  "local_id",
  "date",
  "category",
  "type",
  "amount",
  "description",
  "created_at",
  "updated_at",
  "exported_at"
];

const BUDGETS_HEADERS = [
  "local_id",
  "month",
  "category",
  "amount",
  "created_at",
  "updated_at",
  "exported_at"
];

const INVESTMENTS_HEADERS = [
  "local_id",
  "date",
  "name",
  "initial_value",
  "current_value",
  "description",
  "created_at",
  "updated_at",
  "exported_at"
];

const SYNC_LOG_HEADERS = [
  "exported_at",
  "transactions_exported",
  "budgets_exported",
  "source",
  "notes"
];

type SheetProperties = {
  sheetId?: number;
  title?: string;
};

type SpreadsheetMetadataResponse = {
  spreadsheetId: string;
  spreadsheetUrl?: string;
  sheets?: Array<{
    properties?: SheetProperties;
  }>;
};

type GoogleApiErrorPayload = {
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
};

class GoogleSheetsRequestError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "GoogleSheetsRequestError";
    this.status = status;
  }
}

export type SpreadsheetInfo = {
  spreadsheetId: string;
  spreadsheetUrl?: string;
};

function getAuthorizedHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json"
  };
}

async function parseGoogleApiError(response: Response) {
  try {
    const payload = (await response.json()) as GoogleApiErrorPayload;
    if (payload.error?.message) {
      return payload.error.message;
    }
  } catch {
    // Fallback below if response is not valid JSON.
  }

  return `${response.status} ${response.statusText}`;
}

function sleep(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isRetriableStatus(status?: number) {
  if (!status) {
    return false;
  }

  return [408, 429, 500, 502, 503, 504].includes(status);
}

function isRetriableError(error: unknown) {
  if (error instanceof GoogleSheetsRequestError) {
    return isRetriableStatus(error.status);
  }

  if (error instanceof TypeError) {
    return true;
  }

  return false;
}

async function requestJsonWithRetry<T>(url: string, init: RequestInit, context: string): Promise<T> {
  for (let attempt = 0; attempt < MAX_RETRY_ATTEMPTS; attempt += 1) {
    try {
      return await requestJson<T>(url, init, context);
    } catch (error: unknown) {
      const isLastAttempt = attempt === MAX_RETRY_ATTEMPTS - 1;
      if (isLastAttempt || !isRetriableError(error)) {
        throw error;
      }

      const exponentialDelay = BASE_RETRY_DELAY_MS * 2 ** attempt;
      const jitterMs = Math.floor(Math.random() * 250);
      await sleep(exponentialDelay + jitterMs);
    }
  }

  throw new Error(`${context}: request failed after retry attempts.`);
}

async function requestJson<T>(url: string, init: RequestInit, context: string): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    const message = await parseGoogleApiError(response);
    throw new GoogleSheetsRequestError(`${context}: ${message}`, response.status);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return (await response.json()) as T;
}

async function writeHeaderRow(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  headers: string[]
) {
  const range = encodeURIComponent(`${sheetName}!A1`);
  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}/values/${range}?valueInputOption=RAW`;

  await requestJsonWithRetry(
    url,
    {
      method: "PUT",
      headers: getAuthorizedHeaders(accessToken),
      body: JSON.stringify({
        values: [headers]
      })
    },
    `Failed to write header row for ${sheetName}`
  );
}

function toTransactionRow(transaction: Transaction, exportedAt: string) {
  return [
    transaction.id,
    transaction.date,
    transaction.category,
    transaction.type,
    String(transaction.amount),
    transaction.description ?? "",
    transaction.createdAt,
    transaction.updatedAt,
    exportedAt
  ];
}

function toBudgetRow(budget: Budget, exportedAt: string) {
  return [
    budget.id,
    budget.month,
    budget.category,
    String(budget.amount),
    budget.createdAt,
    budget.updatedAt,
    exportedAt
  ];
}

function toInvestmentRow(investment: Investment, exportedAt: string) {
  return [
    investment.id,
    investment.date,
    investment.name,
    String(investment.initialValue),
    String(investment.currentValue),
    investment.description ?? "",
    investment.createdAt,
    investment.updatedAt,
    exportedAt
  ];
}

async function appendRows(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  rows: string[][]
) {
  if (!rows.length) {
    return;
  }

  const chunks: string[][][] = [];
  for (let start = 0; start < rows.length; start += DEFAULT_APPEND_CHUNK_SIZE) {
    chunks.push(rows.slice(start, start + DEFAULT_APPEND_CHUNK_SIZE));
  }

  const range = encodeURIComponent(`${sheetName}!A1`);
  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  for (const chunk of chunks) {
    await requestJsonWithRetry(
      url,
      {
        method: "POST",
        headers: getAuthorizedHeaders(accessToken),
        body: JSON.stringify({
          majorDimension: "ROWS",
          values: chunk
        })
      },
      `Failed to append rows to ${sheetName}`
    );
  }
}

/**
 * Reads the first column (local_id) of a sheet and returns all existing IDs as
 * a Set for O(1) lookup. This is used to deduplicate rows before appending —
 * on a retry sync, records whose Sheet write succeeded but whose local status
 * update failed would otherwise create a second row.
 */
type ValuesResponse = {
  values?: string[][];
};

async function fetchExistingIds(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string
): Promise<Set<string>> {
  const range = encodeURIComponent(`${sheetName}!A2:A`);
  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}/values/${range}`;

  try {
    const response = await requestJsonWithRetry<ValuesResponse>(
      url,
      { method: "GET", headers: getAuthorizedHeaders(accessToken) },
      `Failed to fetch existing IDs from ${sheetName}`
    );
    const ids = (response.values ?? []).flatMap((row) => (row[0] ? [row[0]] : []));
    return new Set(ids);
  } catch {
    // If we can't read the sheet (e.g. brand new, no data yet), skip dedup.
    return new Set<string>();
  }
}

/**
 * Reads ALL data rows (row 2 onwards) from a sheet and returns an array of
 * { rowIndex (1-based), id } so callers can find which physical rows to delete.
 */
async function fetchAllRowsWithIds(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string
): Promise<Array<{ rowIndex: number; id: string }>> {
  const range = encodeURIComponent(`${sheetName}!A2:A`);
  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}/values/${range}`;

  try {
    const response = await requestJsonWithRetry<ValuesResponse>(
      url,
      { method: "GET", headers: getAuthorizedHeaders(accessToken) },
      `Failed to fetch row IDs from ${sheetName}`
    );

    return (response.values ?? []).flatMap((row, index) => {
      const id = row[0];
      if (!id) return [];
      // index is 0-based within the A2:A range → actual sheet row = index + 2
      return [{ rowIndex: index + 2, id }];
    });
  } catch {
    return [];
  }
}

export type DriveSpreadsheetInfo = {
  id: string;
  name: string;
  modifiedTime?: string;
};

export async function searchExistingSpreadsheets(accessToken: string): Promise<DriveSpreadsheetInfo[]> {
  const query = encodeURIComponent("name contains 'Financial App Sync' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=modifiedTime desc&fields=files(id,name,modifiedTime)`;

  try {
    const result = await requestJsonWithRetry<{ files?: DriveSpreadsheetInfo[] }>(
      url,
      {
        method: "GET",
        headers: getAuthorizedHeaders(accessToken)
      },
      "Failed to search Google Drive for existing spreadsheets"
    );

    return result.files ?? [];
  } catch (error) {
    console.warn("Error searching Drive: ", error);
    return [];
  }
}

export async function fetchSheetRows(
  accessToken: string,
  spreadsheetId: string,
  range: string
): Promise<string[][]> {
  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}/values/${encodeURIComponent(range)}`;
  const response = await requestJsonWithRetry<ValuesResponse>(
    url,
    {
      method: "GET",
      headers: getAuthorizedHeaders(accessToken)
    },
    `Failed to fetch values from range ${range}`
  );

  return response.values ?? [];
}

export function parseTransactionRow(row: string[]): Transaction | null {
  if (!row || row.length < 5 || !row[0] || !row[1] || !row[2] || !row[3]) return null;
  const cleanAmountStr = String(row[4]).replace(/[^\d.-]/g, "");
  const amount = parseFloat(cleanAmountStr);
  if (isNaN(amount)) return null;

  return {
    id: row[0],
    date: row[1],
    category: row[2],
    type: (row[3] === "income" || row[3] === "expense") ? row[3] : "expense",
    amount: amount,
    description: row[5] || "",
    syncStatus: "synced",
    createdAt: row[6] || new Date().toISOString(),
    updatedAt: row[7] || row[6] || new Date().toISOString(),
    lastSyncedAt: row[8] || undefined
  };
}

export function parseBudgetRow(row: string[]): Budget | null {
  if (!row || row.length < 4 || !row[0] || !row[1] || !row[2]) return null;
  const cleanAmountStr = String(row[3]).replace(/[^\d.-]/g, "");
  const amount = parseFloat(cleanAmountStr);
  if (isNaN(amount)) return null;

  return {
    id: row[0],
    month: row[1],
    category: row[2],
    amount: amount,
    syncStatus: "synced",
    createdAt: row[4] || new Date().toISOString(),
    updatedAt: row[5] || row[4] || new Date().toISOString(),
    lastSyncedAt: row[6] || undefined
  };
}

export function parseInvestmentRow(row: string[]): Investment | null {
  if (!row || row.length < 5 || !row[0] || !row[1] || !row[2]) return null;
  const cleanInitialStr = String(row[3]).replace(/[^\d.-]/g, "");
  const cleanCurrentStr = String(row[4]).replace(/[^\d.-]/g, "");
  const initialValue = parseFloat(cleanInitialStr);
  const currentValue = parseFloat(cleanCurrentStr);
  if (isNaN(initialValue) || isNaN(currentValue)) return null;

  return {
    id: row[0],
    date: row[1],
    name: row[2],
    initialValue: initialValue,
    currentValue: currentValue,
    description: row[5] || "",
    syncStatus: "synced",
    createdAt: row[6] || new Date().toISOString(),
    updatedAt: row[7] || row[6] || new Date().toISOString(),
    lastSyncedAt: row[8] || undefined,
    history: [{ date: row[1], value: initialValue }]
  };
}

export async function createSpreadsheet(accessToken: string): Promise<SpreadsheetInfo> {
  const timestamp = new Date().toISOString().slice(0, 10);
  const response = await requestJsonWithRetry<SpreadsheetMetadataResponse>(
    SHEETS_API_BASE_URL,
    {
      method: "POST",
      headers: getAuthorizedHeaders(accessToken),
      body: JSON.stringify({
        properties: {
          title: `Financial App Sync ${timestamp}`
        },
        sheets: [
          { properties: { title: TRANSACTIONS_SHEET_NAME } },
          { properties: { title: BUDGETS_SHEET_NAME } },
          { properties: { title: INVESTMENTS_SHEET_NAME } },
          { properties: { title: SUMMARY_SHEET_NAME } },
          { properties: { title: SYNC_LOG_SHEET_NAME } }
        ]
      })
    },
    "Failed to create spreadsheet"
  );

  return {
    spreadsheetId: response.spreadsheetId,
    spreadsheetUrl: response.spreadsheetUrl
  };
}

export async function getSpreadsheetInfo(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadataResponse> {
  const fields = encodeURIComponent("spreadsheetId,spreadsheetUrl,sheets(properties(sheetId,title))");
  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}?fields=${fields}`;

  return requestJsonWithRetry<SpreadsheetMetadataResponse>(
    url,
    {
      method: "GET",
      headers: getAuthorizedHeaders(accessToken)
    },
    "Failed to read spreadsheet metadata"
  );
}

function findSheetIdByTitle(metadata: SpreadsheetMetadataResponse, title: string): number | undefined {
  const match = (metadata.sheets ?? []).find((sheet) => sheet.properties?.title === title);
  return match?.properties?.sheetId;
}

async function runBatchUpdate(
  accessToken: string,
  spreadsheetId: string,
  requests: unknown[],
  context: string
) {
  if (!requests.length) {
    return;
  }

  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}:batchUpdate`;
  await requestJsonWithRetry(
    url,
    {
      method: "POST",
      headers: getAuthorizedHeaders(accessToken),
      body: JSON.stringify({ requests })
    },
    context
  );
}

function buildFormattingRequests(
  sheetId: number,
  columnCount: number,
  options: {
    currencyColumns?: number[];
    dateColumns?: number[];
    dateTimeColumns?: number[];
    addBasicFilter?: boolean;
  }
): unknown[] {
  const requests: unknown[] = [
    {
      updateSheetProperties: {
        properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
        fields: "gridProperties.frozenRowCount"
      }
    },
    {
      repeatCell: {
        range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
        cell: {
          userEnteredFormat: {
            textFormat: { bold: true },
            backgroundColor: { red: 0.94, green: 0.96, blue: 1 },
            horizontalAlignment: "LEFT"
          }
        },
        fields: "userEnteredFormat(textFormat,backgroundColor,horizontalAlignment)"
      }
    },
    {
      autoResizeDimensions: {
        dimensions: { sheetId, dimension: "COLUMNS", startIndex: 0, endIndex: columnCount }
      }
    }
  ];

  for (const columnIndex of options.currencyColumns ?? []) {
    requests.push({
      repeatCell: {
        range: { sheetId, startRowIndex: 1, startColumnIndex: columnIndex, endColumnIndex: columnIndex + 1 },
        cell: { userEnteredFormat: { numberFormat: { type: "CURRENCY", pattern: CURRENCY_FORMAT_PATTERN } } },
        fields: "userEnteredFormat.numberFormat"
      }
    });
  }

  for (const columnIndex of options.dateColumns ?? []) {
    requests.push({
      repeatCell: {
        range: { sheetId, startRowIndex: 1, startColumnIndex: columnIndex, endColumnIndex: columnIndex + 1 },
        cell: { userEnteredFormat: { numberFormat: { type: "DATE", pattern: DATE_FORMAT_PATTERN } } },
        fields: "userEnteredFormat.numberFormat"
      }
    });
  }

  for (const columnIndex of options.dateTimeColumns ?? []) {
    requests.push({
      repeatCell: {
        range: { sheetId, startRowIndex: 1, startColumnIndex: columnIndex, endColumnIndex: columnIndex + 1 },
        cell: { userEnteredFormat: { numberFormat: { type: "DATE_TIME", pattern: DATETIME_FORMAT_PATTERN } } },
        fields: "userEnteredFormat.numberFormat"
      }
    });
  }

  if (options.addBasicFilter) {
    requests.push({ clearBasicFilter: { sheetId } });
    requests.push({
      setBasicFilter: {
        filter: { range: { sheetId, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: columnCount } }
      }
    });
  }

  return requests;
}

export async function ensureSpreadsheetStructure(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetInfo> {
  let metadata = await getSpreadsheetInfo(accessToken, spreadsheetId);
  const existingTitles = new Set(
    (metadata.sheets ?? [])
      .map((sheet) => sheet.properties?.title)
      .filter((title): title is string => Boolean(title))
  );

  const legacySheetId = findSheetIdByTitle(metadata, LEGACY_METADATA_SHEET_NAME);
  if (legacySheetId !== undefined && !existingTitles.has(SYNC_LOG_SHEET_NAME)) {
    await runBatchUpdate(
      accessToken,
      spreadsheetId,
      [
        {
          updateSheetProperties: {
            properties: { sheetId: legacySheetId, title: SYNC_LOG_SHEET_NAME },
            fields: "title"
          }
        }
      ],
      "Failed to migrate legacy Metadata sheet"
    );
    existingTitles.delete(LEGACY_METADATA_SHEET_NAME);
    existingTitles.add(SYNC_LOG_SHEET_NAME);
  }

  const missingSheetTitles = [
    TRANSACTIONS_SHEET_NAME,
    BUDGETS_SHEET_NAME,
    INVESTMENTS_SHEET_NAME,
    SUMMARY_SHEET_NAME,
    SYNC_LOG_SHEET_NAME
  ].filter((title) => !existingTitles.has(title));

  if (missingSheetTitles.length) {
    await runBatchUpdate(
      accessToken,
      spreadsheetId,
      missingSheetTitles.map((title) => ({ addSheet: { properties: { title } } })),
      "Failed to create required sheets"
    );
  }

  if (missingSheetTitles.length || legacySheetId !== undefined) {
    metadata = await getSpreadsheetInfo(accessToken, spreadsheetId);
  }

  await Promise.all([
    writeHeaderRow(accessToken, spreadsheetId, TRANSACTIONS_SHEET_NAME, TRANSACTIONS_HEADERS),
    writeHeaderRow(accessToken, spreadsheetId, BUDGETS_SHEET_NAME, BUDGETS_HEADERS),
    writeHeaderRow(accessToken, spreadsheetId, INVESTMENTS_SHEET_NAME, INVESTMENTS_HEADERS),
    writeHeaderRow(accessToken, spreadsheetId, SYNC_LOG_SHEET_NAME, SYNC_LOG_HEADERS)
  ]);

  const transactionsSheetId = findSheetIdByTitle(metadata, TRANSACTIONS_SHEET_NAME);
  const budgetsSheetId = findSheetIdByTitle(metadata, BUDGETS_SHEET_NAME);
  const investmentsSheetId = findSheetIdByTitle(metadata, INVESTMENTS_SHEET_NAME);
  const summarySheetId = findSheetIdByTitle(metadata, SUMMARY_SHEET_NAME);
  const syncLogSheetId = findSheetIdByTitle(metadata, SYNC_LOG_SHEET_NAME);

  const formattingRequests: unknown[] = [];

  if (transactionsSheetId !== undefined) {
    formattingRequests.push(
      ...buildFormattingRequests(transactionsSheetId, TRANSACTIONS_HEADERS.length, {
        currencyColumns: [4],
        dateColumns: [1],
        dateTimeColumns: [6, 7, 8],
        addBasicFilter: true
      })
    );
  }

  if (budgetsSheetId !== undefined) {
    formattingRequests.push(
      ...buildFormattingRequests(budgetsSheetId, BUDGETS_HEADERS.length, {
        currencyColumns: [3],
        dateTimeColumns: [4, 5, 6],
        addBasicFilter: true
      })
    );
  }

  if (investmentsSheetId !== undefined) {
    formattingRequests.push(
      ...buildFormattingRequests(investmentsSheetId, INVESTMENTS_HEADERS.length, {
        currencyColumns: [3, 4],
        dateColumns: [1],
        dateTimeColumns: [6, 7, 8],
        addBasicFilter: true
      })
    );
  }

  if (syncLogSheetId !== undefined) {
    formattingRequests.push(
      ...buildFormattingRequests(syncLogSheetId, SYNC_LOG_HEADERS.length, {
        dateTimeColumns: [0],
        addBasicFilter: true
      })
    );
  }

  if (summarySheetId !== undefined) {
    formattingRequests.push(
      {
        updateSheetProperties: {
          properties: { sheetId: summarySheetId, gridProperties: { frozenRowCount: 1 } },
          fields: "gridProperties.frozenRowCount"
        }
      },
      {
        repeatCell: {
          range: { sheetId: summarySheetId, startRowIndex: 0, endRowIndex: 1 },
          cell: {
            userEnteredFormat: {
              textFormat: { bold: true, fontSize: 13 },
              backgroundColor: { red: 0.27, green: 0.37, blue: 0.56 },
              horizontalAlignment: "LEFT"
            }
          },
          fields: "userEnteredFormat(textFormat,backgroundColor,horizontalAlignment)"
        }
      },
      {
        repeatCell: {
          range: { sheetId: summarySheetId, startRowIndex: 0, endRowIndex: 1 },
          cell: { userEnteredFormat: { textFormat: { foregroundColor: { red: 1, green: 1, blue: 1 } } } },
          fields: "userEnteredFormat.textFormat.foregroundColor"
        }
      }
    );
  }

  if (formattingRequests.length) {
    try {
      await runBatchUpdate(accessToken, spreadsheetId, formattingRequests, "Failed to apply sheet formatting");
    } catch {
      // Formatting is a polish step; don't fail the whole sync if a single request is rejected.
    }
  }

  return {
    spreadsheetId: metadata.spreadsheetId,
    spreadsheetUrl: metadata.spreadsheetUrl
  };
}

export async function appendTransactions(
  accessToken: string,
  spreadsheetId: string,
  transactions: Transaction[],
  exportedAt: string
) {
  // Fetch existing IDs to guard against duplicates on retry syncs.
  const existingIds = await fetchExistingIds(accessToken, spreadsheetId, TRANSACTIONS_SHEET_NAME);
  const newTransactions = existingIds.size
    ? transactions.filter((t) => !existingIds.has(t.id))
    : transactions;

  const rows = newTransactions.map((transaction) => toTransactionRow(transaction, exportedAt));
  await appendRows(accessToken, spreadsheetId, TRANSACTIONS_SHEET_NAME, rows);
}
export async function appendBudgets(
  accessToken: string,
  spreadsheetId: string,
  budgets: Budget[],
  exportedAt: string
) {
  const existingIds = await fetchExistingIds(accessToken, spreadsheetId, BUDGETS_SHEET_NAME);
  const newBudgets = existingIds.size
    ? budgets.filter((b) => !existingIds.has(b.id))
    : budgets;

  const rows = newBudgets.map((budget) => toBudgetRow(budget, exportedAt));
  await appendRows(accessToken, spreadsheetId, BUDGETS_SHEET_NAME, rows);
}

export async function appendInvestments(
  accessToken: string,
  spreadsheetId: string,
  investments: Investment[],
  exportedAt: string
) {
  const existingIds = await fetchExistingIds(accessToken, spreadsheetId, INVESTMENTS_SHEET_NAME);
  const newInvestments = existingIds.size
    ? investments.filter((i) => !existingIds.has(i.id))
    : investments;

  const rows = newInvestments.map((investment) => toInvestmentRow(investment, exportedAt));
  await appendRows(accessToken, spreadsheetId, INVESTMENTS_SHEET_NAME, rows);
}


/**
 * Reconciles deletions between the local store and Google Sheets.
 *
 * Algorithm:
 *  1. Fetch every `local_id` currently in the sheet (column A, rows 2+).
 *  2. Compare against the `localIds` set passed in (the ground-truth local IDs).
 *  3. Build a list of sheet row indices (1-based) that no longer have a local
 *     counterpart.
 *  4. Delete those rows bottom-up via a batchUpdate deleteDimension request so
 *     that earlier row indices stay stable during the loop.
 *
 * Rows are deleted bottom-up (highest index first) so that deleting one row
 * doesn't shift the indices of rows above it.
 *
 * @param localIds  Set of IDs currently in the local store for this entity type.
 */
export async function reconcileSheetDeletions(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  localIds: Set<string>
): Promise<number> {
  const metadata = await getSpreadsheetInfo(accessToken, spreadsheetId);
  const sheetId = findSheetIdByTitle(metadata, sheetName);
  if (sheetId === undefined) {
    // Sheet doesn't exist yet — nothing to reconcile.
    return 0;
  }

  const sheetRows = await fetchAllRowsWithIds(accessToken, spreadsheetId, sheetName);

  // Find rows in the sheet that are NOT in the local store → they were deleted locally.
  const rowsToDelete = sheetRows
    .filter((row) => !localIds.has(row.id))
    // Sort descending so we delete from the bottom up (preserves higher-row indices).
    .sort((a, b) => b.rowIndex - a.rowIndex);

  if (!rowsToDelete.length) {
    return 0;
  }

  // Build one deleteDimension request per row.
  // rowIndex is 1-based (sheet row number); Sheets API startIndex is 0-based.
  const deleteRequests = rowsToDelete.map((row) => ({
    deleteDimension: {
      range: {
        sheetId,
        dimension: "ROWS",
        startIndex: row.rowIndex - 1, // convert to 0-based
        endIndex: row.rowIndex        // exclusive upper bound
      }
    }
  }));

  await runBatchUpdate(
    accessToken,
    spreadsheetId,
    deleteRequests,
    `Failed to delete ${rowsToDelete.length} removed rows from ${sheetName}`
  );

  return rowsToDelete.length;
}

export async function appendSyncLogRow(
  accessToken: string,
  spreadsheetId: string,
  params: {
    exportedAt: string;
    transactionsExported: number;
    budgetsExported: number;
    notes?: string;
  }
) {
  const row = [
    params.exportedAt,
    String(params.transactionsExported),
    String(params.budgetsExported),
    "financial-app",
    params.notes ?? "manual-sync"
  ];

  await appendRows(accessToken, spreadsheetId, SYNC_LOG_SHEET_NAME, [row]);
}

async function clearRange(accessToken: string, spreadsheetId: string, range: string, context: string) {
  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}/values/${encodeURIComponent(range)}:clear`;
  await requestJsonWithRetry(
    url,
    {
      method: "POST",
      headers: getAuthorizedHeaders(accessToken),
      body: JSON.stringify({})
    },
    context
  );
}

async function updateRange(
  accessToken: string,
  spreadsheetId: string,
  range: string,
  values: (string | number)[][],
  context: string
) {
  const url = `${SHEETS_API_BASE_URL}/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
  await requestJsonWithRetry(
    url,
    {
      method: "PUT",
      headers: getAuthorizedHeaders(accessToken),
      body: JSON.stringify({ majorDimension: "ROWS", values })
    },
    context
  );
}

function roundTo(value: number, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export async function writeSummarySheet(
  accessToken: string,
  spreadsheetId: string,
  transactions: Transaction[],
  budgets: Budget[],
  investments: Investment[],
  context: {
    exportedAt: string;
    lastSyncStatus?: string;
    totalTransactions: number;
    totalBudgets: number;
    totalInvestments: number;
    pendingTransactions: number;
    pendingBudgets: number;
    pendingInvestments: number;
    failedTransactions: number;
    failedBudgets: number;
    failedInvestments: number;
  }
) {
  const monthlySummaries: MonthlySummary[] = getMonthlySummaries(transactions, investments).slice(-12);
  const currentMonth = monthlySummaries.length
    ? monthlySummaries[monthlySummaries.length - 1].month
    : getMonthKey(new Date().toISOString());

  const latestKpis = getKpis(transactions, investments, currentMonth);
  const categorySpend = getCategorySpend(transactions, currentMonth);
  const monthBudgets = budgets.filter((budget) => budget.month === currentMonth);
  const budgetByCategory = new Map(monthBudgets.map((budget) => [budget.category, budget.amount]));
  const allCategories = new Set<string>([
    ...categorySpend.map((entry) => entry.category),
    ...monthBudgets.map((budget) => budget.category)
  ]);

  const rows: (string | number)[][] = [];

  rows.push(["Financial App Summary"]);
  rows.push(["Last updated", context.exportedAt]);
  rows.push(["Last status", context.lastSyncStatus ?? ""]);
  rows.push([]);

  rows.push(["At a glance"]);
  rows.push(["Metric", "Value"]);
  rows.push(["Total transactions", context.totalTransactions]);
  rows.push(["Total budgets", context.totalBudgets]);
  rows.push(["Total investments", context.totalInvestments]);
  rows.push(["Pending transactions", context.pendingTransactions]);
  rows.push(["Pending budgets", context.pendingBudgets]);
  rows.push(["Pending investments", context.pendingInvestments]);
  rows.push(["Failed transactions", context.failedTransactions]);
  rows.push(["Failed budgets", context.failedBudgets]);
  rows.push(["Failed investments", context.failedInvestments]);
  rows.push([]);

  // Portfolio details
  const totalPrincipal = investments.reduce((sum, inv) => sum + inv.initialValue, 0);
  const totalCurrentValue = investments.reduce((sum, inv) => sum + inv.currentValue, 0);
  const netReturn = totalCurrentValue - totalPrincipal;
  const returnPct = totalPrincipal > 0 ? (netReturn / totalPrincipal) * 100 : 0;

  rows.push(["Investments Portfolio Summary"]);
  rows.push(["Metric", "Value"]);
  rows.push(["Total Invested (Principal)", roundTo(totalPrincipal)]);
  rows.push(["Total Portfolio Value", roundTo(totalCurrentValue)]);
  rows.push(["Net Returns", roundTo(netReturn)]);
  rows.push(["ROI %", `${returnPct.toFixed(1)}%`]);
  rows.push([]);

  rows.push([`Current month (${currentMonth})`]);
  rows.push(["Income", roundTo(latestKpis.totalIncome)]);
  rows.push(["Expense", roundTo(latestKpis.totalExpense)]);
  rows.push(["Savings", roundTo(latestKpis.savings)]);
  rows.push(["Savings rate", `${(latestKpis.savingsRate * 100).toFixed(1)}%`]);
  rows.push([]);

  rows.push(["Monthly rollup (last 12 months)"]);
  rows.push(["Month", "Income", "Expense", "Savings", "Savings rate"]);
  for (const summary of monthlySummaries) {
    rows.push([
      summary.month,
      roundTo(summary.totalIncome),
      roundTo(summary.totalExpense),
      roundTo(summary.savings),
      `${(summary.savingsRate * 100).toFixed(1)}%`
    ]);
  }
  rows.push([]);

  rows.push([`Category spend vs budget (${currentMonth})`]);
  rows.push(["Category", "Spent", "Budget", "Variance", "% of budget"]);
  const sortedCategories = Array.from(allCategories).sort();
  for (const category of sortedCategories) {
    const spent = categorySpend.find((entry) => entry.category === category)?.amount ?? 0;
    const budget = budgetByCategory.get(category) ?? 0;
    const variance = budget - spent;
    const pctOfBudget = budget > 0 ? `${((spent / budget) * 100).toFixed(1)}%` : "n/a";
    rows.push([category, roundTo(spent), roundTo(budget), roundTo(variance), pctOfBudget]);
  }

  await clearRange(accessToken, spreadsheetId, `${SUMMARY_SHEET_NAME}!A1:Z2000`, "Failed to clear Summary sheet");
  await updateRange(accessToken, spreadsheetId, `${SUMMARY_SHEET_NAME}!A1`, rows, "Failed to write Summary sheet");
}
