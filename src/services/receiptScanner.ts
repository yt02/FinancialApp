import { ImagePickerAsset } from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { Platform } from "react-native";

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../constants/categories";
import {
  callGeminiApi,
  extractGeminiText,
  extractJsonObject,
  getGeminiModel,
  GeminiRequestError,
  stripCodeFences
} from "./geminiClient";
import { TransactionType, ReceiptItem } from "../types/finance";
import { getCurrentDateISO } from "../utils/date";
import { parseLocalOcrText } from "./localOcrParser";

type ParsedGeminiPayload = {
  merchant_name?: unknown;
  total_amount?: unknown;
  date?: unknown;
  category?: unknown;
  type?: unknown;
  line_items?: unknown;
};

export type ReceiptScanResult = {
  merchantName?: string;
  totalAmount: number;
  date: string;
  category: string;
  type: TransactionType;
  description?: string;
  rawResponse: string;
  items?: ReceiptItem[];
};

export class ReceiptScanError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReceiptScanError";
  }
}

const incomeCategories = new Set<string>(INCOME_CATEGORIES);
const expenseCategories = new Set<string>(EXPENSE_CATEGORIES);

// Re-export so callers that only need the key/model don't have to import geminiClient directly.
export { getGeminiModel };
export function getGeminiApiKey() {
  return process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? "";
}

export function parseGeminiReceiptResponse(
  rawText: string,
  fallbackDate = getCurrentDateISO()
): ReceiptScanResult {
  const jsonText = extractJsonObject(
    stripCodeFences(rawText),
    "Gemini did not return a JSON object."
  );
  const parsed = JSON.parse(jsonText) as ParsedGeminiPayload;

  const merchantName = normalizeOptionalString(parsed.merchant_name);
  const totalAmount = normalizePositiveAmount(parsed.total_amount);
  const normalizedDate = normalizeDate(parsed.date, fallbackDate);
  const normalizedCategory = normalizeCategory(parsed.category);
  const normalizedType = deriveType(parsed.type, normalizedCategory);

  let items: ReceiptItem[] | undefined = undefined;
  if (Array.isArray(parsed.line_items)) {
    items = parsed.line_items.reduce<ReceiptItem[]>((acc, item: any) => {
      const price = tryNormalizePositiveAmount(item?.price);
      if (price === null) return acc;
      acc.push({
        name: normalizeOptionalString(item?.name) || "Unknown Item",
        price
      });
      return acc;
    }, []);
  }

  return {
    merchantName,
    totalAmount,
    date: normalizedDate,
    category: normalizedCategory,
    type: normalizedType,
    description: merchantName,
    rawResponse: rawText.trim(),
    items: items && items.length > 0 ? items : undefined
  };
}

function isDryRunEnabled(): boolean {
  return process.env.EXPO_PUBLIC_RECEIPT_SCANNER_DRY_RUN === "true";
}

async function runDryRunScan(asset: ImagePickerAsset): Promise<ReceiptScanResult> {
  console.log("[receiptScanner] DRY RUN mode active — skipping Gemini & ML Kit calls.");
  let preparedSummary = "skipped";
  try {
    const prepared = await prepareImageForUpload(asset);
    preparedSummary = `${prepared.mimeType} base64Length=${prepared.base64.length}`;
  } catch (error) {
    console.error("[receiptScanner] DRY RUN prepareImageForUpload failed:", error);
    preparedSummary = `error: ${(error as Error).message}`;
  }
  console.log(`[receiptScanner] DRY RUN image prep: ${preparedSummary}`);
  return {
    merchantName: "Dry Run Merchant",
    totalAmount: 12.34,
    date: getCurrentDateISO(),
    category: "Other Expense",
    type: "expense",
    description: "Dry Run Merchant",
    rawResponse: `DRY_RUN imagePrep=${preparedSummary}`,
    items: [
      { name: "Test Item A", price: 10.0 },
      { name: "Test Item B", price: 2.34 }
    ]
  };
}

export async function scanTransactionFromImage(asset: ImagePickerAsset): Promise<ReceiptScanResult> {
  if (isDryRunEnabled()) {
    return runDryRunScan(asset);
  }

  // On native platforms: use ML Kit for fast local OCR, then send the text
  // (not the image) to Gemini for accurate item/category extraction.
  // This avoids the heavy image upload while getting LLM-level accuracy.
  if (Platform.OS !== "web" && asset.uri) {
    try {
      const TextRecognition = require("@react-native-ml-kit/text-recognition").default;
      console.log("[receiptScanner] Running local ML Kit OCR...");
      const result = await TextRecognition.recognize(asset.uri);
      const rawText = result.text;

      if (rawText) {
        console.log(`[receiptScanner] ML Kit OCR done (${rawText.length} chars). Sending text to Gemini...`);

        // Always send OCR text to Gemini for accurate items + category extraction.
        // If Gemini fails (offline / rate-limited), fall back to local regex.
        try {
          return await fallbackToGeminiText(rawText);
        } catch (geminiError) {
          console.warn("[receiptScanner] Gemini text failed, using local regex fallback:", geminiError);
          const localParsed = parseLocalOcrText(rawText);

          if (localParsed.isReliable && localParsed.amount) {
            console.log(
              `[receiptScanner] Local regex fallback. Total=${localParsed.amount}, ` +
              `Items=${localParsed.items?.length ?? 0}`
            );
            return {
              merchantName: localParsed.merchantName,
              totalAmount: localParsed.amount,
              date: localParsed.date || getCurrentDateISO(),
              category: "Other Expense",
              type: "expense",
              description: localParsed.merchantName,
              rawResponse: rawText,
              items: localParsed.items,
            };
          }

          // Local regex also failed — re-throw the Gemini error
          throw geminiError;
        }
      }
    } catch (e) {
      console.warn("[receiptScanner] Local OCR pipeline failed, falling back to Gemini Image:", e);
    }
  }

  // Web or full fallback: send the image directly to Gemini Vision
  return await fallbackToGeminiImage(asset);
}

async function fallbackToGeminiText(text: string): Promise<ReceiptScanResult> {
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
                  "You are a receipt parser. Reply with EXACTLY ONE JSON object.",
                  "No prose, no commentary, no markdown code fences.",
                  "Your reply MUST start with `{` and end with `}`.",
                  "Required keys: merchant_name (string), total_amount (number), date (YYYY-MM-DD string), category (string), type (\"income\" or \"expense\").",
                  "Optional key: line_items (array of {name: string, price: number}). Include tax, tip and service charge as line items only if their value is greater than zero.",
                  `Allowed income categories: ${INCOME_CATEGORIES.join(", ")}.`,
                  `Allowed expense categories: ${EXPENSE_CATEGORIES.join(", ")}.`,
                  "Choose the closest category from the allowed lists. If unsure, use \"Other Expense\" with type \"expense\".",
                  "\n\n--- RECEIPT TEXT ---\n" + text
                ].join(" ")
              }
            ]
          }
        ]
      },
      "Receipt scan (Text Fallback)"
    );
  } catch (error: unknown) {
    if (error instanceof GeminiRequestError) {
      throw new ReceiptScanError(error.message);
    }
    throw error;
  }
  return processGeminiData(data);
}

async function fallbackToGeminiImage(asset: ImagePickerAsset): Promise<ReceiptScanResult> {
  let prepared: { base64: string; mimeType: string };
  try {
    prepared = await prepareImageForUpload(asset);
  } catch (error) {
    console.error("[receiptScanner] Failed to prepare image:", error);
    throw new ReceiptScanError(
      "Could not read the selected image from device storage. Please try another photo."
    );
  }

  const { base64: base64Data, mimeType } = prepared;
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
                  "You are a receipt parser. Reply with EXACTLY ONE JSON object.",
                  "No prose, no commentary, no markdown code fences.",
                  "Your reply MUST start with `{` and end with `}`.",
                  "Required keys: merchant_name (string), total_amount (number), date (YYYY-MM-DD string), category (string), type (\"income\" or \"expense\").",
                  "Optional key: line_items (array of {name: string, price: number}). Include tax, tip and service charge as line items only if their value is greater than zero.",
                  `Allowed income categories: ${INCOME_CATEGORIES.join(", ")}.`,
                  `Allowed expense categories: ${EXPENSE_CATEGORIES.join(", ")}.`,
                  "Choose the closest category from the allowed lists. If unsure, use \"Other Expense\" with type \"expense\"."
                ].join(" ")
              },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data
                }
              }
            ]
          }
        ]
      },
      "Receipt scan"
    );
  } catch (error: unknown) {
    if (error instanceof GeminiRequestError) {
      throw new ReceiptScanError(error.message);
    }
    throw error;
  }

  return processGeminiData(data);
}

function processGeminiData(data: any): ReceiptScanResult {
  const aiText = extractGeminiText(data);
  if (!aiText) {
    throw new ReceiptScanError("Gemini returned an empty response for this image.");
  }

  try {
    return parseGeminiReceiptResponse(aiText);
  } catch (error) {
    if (error instanceof ReceiptScanError) {
      throw error;
    }
    if (error instanceof SyntaxError) {
      throw new ReceiptScanError("Gemini returned invalid JSON. Please try a clearer image.");
    }
    throw new ReceiptScanError("Could not understand Gemini's response. Please try again.");
  }
}

function normalizeOptionalString(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

function normalizePositiveAmount(value: unknown) {
  const result = tryNormalizePositiveAmount(value);
  if (result === null) {
    throw new ReceiptScanError("Gemini could not determine a valid transaction amount.");
  }
  return result;
}

// Lenient variant for line-item prices: returns null instead of throwing on
// missing / zero / negative / unparseable values. Lets callers skip bad rows
// without aborting the whole receipt parse.
function tryNormalizePositiveAmount(value: unknown): number | null {
  let parsed: number;
  if (typeof value === "number") {
    parsed = value;
  } else if (typeof value === "string") {
    parsed = parseAmountString(value);
  } else if (value === null || value === undefined) {
    return null;
  } else {
    parsed = Number(value);
  }
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return Math.round(parsed * 100) / 100;
}

// Strips currency symbols / labels (RM, $, USD, MYR, etc.) and normalizes
// thousands & decimal separators so Gemma-style strings like "RM 1,234.56"
// or "MYR 180,00" parse to a plain number.
function parseAmountString(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return NaN;
  // Keep digits, dot, comma and minus only.
  let cleaned = trimmed.replace(/[^0-9.,-]/g, "");
  if (!cleaned) return NaN;
  const hasDot = cleaned.includes(".");
  const hasComma = cleaned.includes(",");
  if (hasDot && hasComma) {
    // Both present: assume comma is the thousands separator.
    cleaned = cleaned.replace(/,/g, "");
  } else if (hasComma && !hasDot) {
    // Only comma: treat last comma as decimal, drop the rest.
    const lastComma = cleaned.lastIndexOf(",");
    cleaned = cleaned.slice(0, lastComma).replace(/,/g, "") + "." + cleaned.slice(lastComma + 1);
  }
  return Number(cleaned);
}

function normalizeDate(value: unknown, fallbackDate: string) {
  if (typeof value !== "string") {
    return fallbackDate;
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : fallbackDate;
}

function normalizeCategory(value: unknown) {
  if (typeof value !== "string") {
    return "Other Expense";
  }
  const trimmed = value.trim();
  if (incomeCategories.has(trimmed) || expenseCategories.has(trimmed)) {
    return trimmed;
  }
  return "Other Expense";
}

function deriveType(value: unknown, category: string): TransactionType {
  if (incomeCategories.has(category)) {
    return "income";
  }
  if (expenseCategories.has(category)) {
    return "expense";
  }
  return value === "income" || value === "expense" ? value : "expense";
}

const MAX_IMAGE_DIMENSION = 1600;

async function prepareImageForUpload(
  asset: ImagePickerAsset
): Promise<{ base64: string; mimeType: string }> {
  // 1) Resize oversized images to keep request payloads small. Skipped if the
  //    asset is already small or if dimensions are unknown (resize would no-op).
  const longestEdge = Math.max(asset.width ?? 0, asset.height ?? 0);
  const needsResize = longestEdge > MAX_IMAGE_DIMENSION;

  if (needsResize && asset.uri) {
    try {
      const targetWidth =
        (asset.width ?? 0) >= (asset.height ?? 0) ? MAX_IMAGE_DIMENSION : undefined;
      const targetHeight = targetWidth === undefined ? MAX_IMAGE_DIMENSION : undefined;
      const result = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: targetWidth, height: targetHeight } }],
        {
          base64: true,
          compress: 0.7,
          format: ImageManipulator.SaveFormat.JPEG
        }
      );
      if (result.base64) {
        console.log(
          `[receiptScanner] Resized image ${asset.width}x${asset.height} -> ${result.width}x${result.height}`
        );
        return { base64: result.base64, mimeType: "image/jpeg" };
      }
    } catch (error) {
      console.error("[receiptScanner] ImageManipulator resize failed, falling back:", error);
    }
  }

  // 2) Use the picker's base64 directly when available (covers web and mobile
  //    when no resize was needed and the picker honored base64: true).
  if (asset.base64) {
    const mimeType = asset.mimeType || inferMimeTypeFromUri(asset.uri) || "image/jpeg";
    return { base64: asset.base64, mimeType };
  }

  // 3) data: URI (web fallback).
  if (asset.uri?.startsWith("data:")) {
    const match = /^data:([^;]+);base64,(.+)$/.exec(asset.uri);
    if (match) {
      return { base64: match[2], mimeType: match[1] };
    }
  }

  // 4) Mobile last-resort: read the file from disk via expo-file-system legacy.
  //    More reliable for picker-issued URIs than the new File class.
  if (Platform.OS !== "web" && asset.uri) {
    const Legacy = require("expo-file-system/legacy");
    const base64 = await Legacy.readAsStringAsync(asset.uri, {
      encoding: Legacy.EncodingType.Base64
    });
    const mimeType = asset.mimeType || inferMimeTypeFromUri(asset.uri) || "image/jpeg";
    return { base64, mimeType };
  }

  throw new Error("No usable image data found on asset.");
}

function inferMimeTypeFromUri(uri?: string) {
  if (!uri) return undefined;
  if (uri.endsWith(".png")) return "image/png";
  if (uri.endsWith(".webp")) return "image/webp";
  return undefined;
}
