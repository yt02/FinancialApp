/**
 * Normalizes a user-typed amount string:
 * - Accepts comma or dot as decimal separator
 * - Strips non-numeric characters
 * - Clamps decimal part to 2 digits
 */
export function sanitizeAmountInput(value: string): string {
  const normalized = value.replace(",", ".");
  const digitsAndDot = normalized.replace(/[^0-9.]/g, "");
  const parts = digitsAndDot.split(".");

  if (parts.length <= 1) {
    return digitsAndDot;
  }

  const integerPart = parts[0];
  const decimalPart = parts.slice(1).join("").slice(0, 2);
  return `${integerPart}.${decimalPart}`;
}
