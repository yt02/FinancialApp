import { getCurrentDateISO } from "../utils/date";
import { ReceiptItem } from "../types/finance";

export type LocalOcrResult = {
  amount?: number;
  date?: string;
  merchantName?: string;
  items?: ReceiptItem[];
  isReliable: boolean;
};

/**
 * Parse raw OCR text from a receipt and extract structured data.
 *
 * The parser is optimised for Malaysian (RM / MYR) receipts but also handles
 * generic formats. It tries to identify the **total** amount rather than
 * the first number it sees, and extracts individual line items when possible.
 */
export function parseLocalOcrText(rawText: string): LocalOcrResult {
  const items = extractLineItems(rawText);
  const amount = extractTotalAmount(rawText, items);
  const date = extractDate(rawText) || getCurrentDateISO();
  const merchantName = extractMerchantName(rawText);

  // Reliable when we found a positive total amount
  const isReliable = amount !== undefined && amount > 0;

  return { amount, date, merchantName, items: items.length > 0 ? items : undefined, isReliable };
}

// ---------------------------------------------------------------------------
// Total amount extraction
// ---------------------------------------------------------------------------

/**
 * Extract the receipt *total* amount.  Strategy:
 *
 * 1. Look for lines explicitly labelled "TOTAL", "GRAND TOTAL", "JUMLAH"
 *    (Malay), "AMOUNT DUE", etc.  These are the most reliable.
 * 2. If no labelled total is found, fall back to the *largest* RM-prefixed
 *    number (which is usually the total on Malaysian receipts).
 * 3. If items were successfully extracted, sum them and compare – use the
 *    labelled total if it's close; otherwise prefer the labelled value.
 */
export function extractTotalAmount(
  text: string,
  items: ReceiptItem[]
): number | undefined {
  // ----- 1.  Labelled totals (highest priority) -------------------------
  const labelledTotal = extractLabelledTotal(text);

  // ----- 2.  All RM-prefixed amounts (fallback) -------------------------
  const rmAmounts = extractAllRmAmounts(text);

  // ----- 3.  Determine the best candidate --------------------------------
  if (labelledTotal !== undefined && labelledTotal > 0) {
    return labelledTotal;
  }

  // If items were extracted, their sum is a decent proxy for the total
  if (items.length > 0) {
    const itemsSum = roundTwo(items.reduce((sum, i) => sum + i.price, 0));
    if (itemsSum > 0) return itemsSum;
  }

  // Fallback: pick the largest RM amount – on most receipts this is the total
  if (rmAmounts.length > 0) {
    return Math.max(...rmAmounts);
  }

  // Last resort: largest decimal in the text
  const allDecimals = Array.from(text.matchAll(/(\d+\.\d{2})/g))
    .map((m) => parseFloat(m[1]))
    .filter((n) => n > 0);
  if (allDecimals.length > 0) {
    return Math.max(...allDecimals);
  }

  return undefined;
}

/**
 * Look for a number on the same line as a "total"-like label.
 *
 * Handles patterns such as:
 *   TOTAL         RM 45.90
 *   Grand Total   RM45.90
 *   JUMLAH BESAR  45.90
 *   AMOUNT DUE    RM 45.90
 *   Total (incl. GST)  RM45.90
 */
function extractLabelledTotal(text: string): number | undefined {
  // Split into lines and search from the bottom up – "GRAND TOTAL" usually
  // appears after "SUBTOTAL", so we prefer the later occurrence.
  const lines = text.split(/\n/).reverse();

  const totalLabels =
    /\b(GRAND\s*TOTAL|TOTAL\s*(?:\(.*?\))?|JUMLAH\s*(?:BESAR)?|AMOUNT\s*DUE|NET\s*TOTAL|BAYAR|PAYABLE|NETT)\b/i;

  for (const line of lines) {
    if (!totalLabels.test(line)) continue;

    // Skip lines explicitly labelled as sub-total
    if (/\b(SUB[\s-]?TOTAL|SUBTOTAL)\b/i.test(line)) continue;

    // Try to find an RM amount on this line
    const rmMatch = line.match(/RM\s*(\d+[,.]?\d*\.?\d*)/i);
    if (rmMatch) {
      const val = parseMalaysianNumber(rmMatch[1]);
      if (val > 0) return val;
    }

    // Fallback: any decimal number on the same line
    const numMatch = line.match(/(\d+[,.]?\d*\.\d{2})/);
    if (numMatch) {
      const val = parseMalaysianNumber(numMatch[1]);
      if (val > 0) return val;
    }
  }

  return undefined;
}

/**
 * Collect every RM-prefixed number in the text.
 */
function extractAllRmAmounts(text: string): number[] {
  const results: number[] = [];
  const matches = text.matchAll(/RM\s*(\d+[,.]?\d*\.?\d*)/gi);
  for (const m of matches) {
    const val = parseMalaysianNumber(m[1]);
    if (val > 0) results.push(val);
  }
  return results;
}

/** Parse "1,234.56" or "1234.56" into a number. */
function parseMalaysianNumber(raw: string): number {
  const cleaned = raw.replace(/,/g, "");
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? roundTwo(val) : 0;
}

function roundTwo(n: number): number {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------------------
// Line item extraction
// ---------------------------------------------------------------------------

/**
 * Extract individual line items from the OCR text.
 *
 * Common receipt patterns:
 *   Coffee Latte        RM 12.50
 *   2 x Roti Canai      RM  6.00
 *   Nasi Lemak        1  10.00
 *   GST 6%                 0.72
 */
export function extractLineItems(text: string): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  const lines = text.split(/\n/);

  // Lines that look like totals / headers / non-item content – skip them
  const skipPatterns =
    /\b(TOTAL|SUBTOTAL|SUB[\s-]?TOTAL|GRAND|CHANGE|CASH|VISA|MASTER|CARD|CREDIT|DEBIT|JUMLAH|BAYAR|AMOUNT|PAYMENT|THANK|TERIMA|RECEIPT|INVOICE|TAX\s*ID|GST\s*REG|SST\s*REG|DATE|TIME|CASHIER|TABLE|ORDER)\b/i;

  // Pattern: <name> <RM> <price>
  const rmLinePattern = /^(.+?)\s+RM\s*(\d+[,.]?\d*\.?\d*)\s*$/i;
  // Pattern: <name> <price> (no RM prefix, but has decimal)
  const implicitPricePattern = /^(.+?)\s{2,}(\d+\.\d{2})\s*$/;
  // Pattern: <qty> x <name> <RM> <price>
  const qtyLinePattern = /^\d+\s*[xX×]\s*(.+?)\s+RM\s*(\d+[,.]?\d*\.?\d*)\s*$/i;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 4) continue;
    if (skipPatterns.test(trimmed)) continue;

    let name: string | undefined;
    let price: number | undefined;

    // Try qty pattern first
    let match = trimmed.match(qtyLinePattern);
    if (match) {
      name = match[1].trim();
      price = parseMalaysianNumber(match[2]);
    }

    // Then RM-prefixed pattern
    if (!name) {
      match = trimmed.match(rmLinePattern);
      if (match) {
        name = match[1].trim();
        price = parseMalaysianNumber(match[2]);
      }
    }

    // Then implicit price pattern
    if (!name) {
      match = trimmed.match(implicitPricePattern);
      if (match) {
        name = match[1].trim();
        price = parseFloat(match[2]);
      }
    }

    if (name && price && price > 0 && name.length >= 2) {
      // Clean up typical OCR artefacts from the name
      const cleanedName = name
        .replace(/^[\-–—*•·]\s*/, "") // leading bullets
        .replace(/\s{2,}/g, " ")      // collapse whitespace
        .trim();

      if (cleanedName.length >= 2) {
        items.push({ name: cleanedName, price: roundTwo(price) });
      }
    }
  }

  return items;
}

// ---------------------------------------------------------------------------
// Date extraction
// ---------------------------------------------------------------------------

export function extractDate(text: string): string | undefined {
  // YYYY-MM-DD (ISO)
  const isoMatch = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const ukMatch = text.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
  if (ukMatch) {
    return `${ukMatch[3]}-${ukMatch[2]}-${ukMatch[1]}`;
  }

  // DD MMM YYYY (e.g. 15 Aug 2025)
  const textMonthMatch = text.match(
    /(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})/i
  );
  if (textMonthMatch) {
    const day = textMonthMatch[1].padStart(2, "0");
    const monthStr = textMonthMatch[2].toLowerCase();
    const year = textMonthMatch[3];
    const months: Record<string, string> = {
      jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
      jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
    };
    return `${year}-${months[monthStr]}-${day}`;
  }

  return undefined;
}

// ---------------------------------------------------------------------------
// Merchant name extraction
// ---------------------------------------------------------------------------

export function extractMerchantName(text: string): string | undefined {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);

  // Look for common merchant prefixes
  const prefixPatterns = [
    /merchant\s*name\s*[:\-]?\s*(.+)/i,
    /payee\s*[:\-]?\s*(.+)/i,
    /paid\s*to\s*[:\-]?\s*(.+)/i,
    /receipt\s*from\s*[:\-]?\s*(.+)/i,
  ];

  for (const line of lines) {
    for (const pattern of prefixPatterns) {
      const match = line.match(pattern);
      if (match && match[1]) {
        return match[1].trim();
      }
    }
  }

  // Heuristic: first or second line that isn't a date or receipt/invoice header
  const headerPattern = /^(receipt|invoice|tax|payment|order|date|time|tel|fax|no\.|#|\d{2}[\/\-]\d{2})/i;
  for (let i = 0; i < Math.min(3, lines.length); i++) {
    const line = lines[i];
    if (!headerPattern.test(line) && line.length > 2 && line.length < 60) {
      return line;
    }
  }

  return undefined;
}
