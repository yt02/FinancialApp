import { parseGeminiReceiptResponse, ReceiptScanError } from "./receiptScanner";

describe("parseGeminiReceiptResponse", () => {
  it("parses a valid JSON response", () => {
    const result = parseGeminiReceiptResponse(
      JSON.stringify({
        merchant_name: "Village Grocer",
        total_amount: 24.9,
        date: "2026-04-15",
        category: "Food",
        type: "expense"
      }),
      "2026-04-23"
    );

    expect(result.merchantName).toBe("Village Grocer");
    expect(result.totalAmount).toBe(24.9);
    expect(result.date).toBe("2026-04-15");
    expect(result.category).toBe("Food");
    expect(result.type).toBe("expense");
    expect(result.description).toBe("Village Grocer");
  });

  it("strips markdown fences before parsing", () => {
    const result = parseGeminiReceiptResponse(
      "```json\n{\"merchant_name\":\"Shell\",\"total_amount\":55.4,\"date\":\"2026-04-02\",\"category\":\"Transport\",\"type\":\"expense\"}\n```",
      "2026-04-23"
    );

    expect(result.merchantName).toBe("Shell");
    expect(result.category).toBe("Transport");
  });

  it("falls back to Other Expense when category is invalid", () => {
    const result = parseGeminiReceiptResponse(
      JSON.stringify({
        merchant_name: "Unknown Shop",
        total_amount: 88,
        date: "2026-04-03",
        category: "Mystery Category",
        type: "expense"
      }),
      "2026-04-23"
    );

    expect(result.category).toBe("Other Expense");
    expect(result.type).toBe("expense");
  });

  it("defaults to expense when type is missing or invalid", () => {
    const result = parseGeminiReceiptResponse(
      JSON.stringify({
        merchant_name: "TNB",
        total_amount: 120,
        date: "2026-04-01",
        category: "Utilities",
        type: "credit"
      }),
      "2026-04-23"
    );

    expect(result.type).toBe("expense");
  });

  it("falls back to today when date is invalid", () => {
    const result = parseGeminiReceiptResponse(
      JSON.stringify({
        merchant_name: "AEON",
        total_amount: 75.5,
        date: "15/04/2026",
        category: "Shopping",
        type: "expense"
      }),
      "2026-04-23"
    );

    expect(result.date).toBe("2026-04-23");
  });

  it("throws when amount is invalid", () => {
    expect(() =>
      parseGeminiReceiptResponse(
        JSON.stringify({
          merchant_name: "Cafe",
          total_amount: 0,
          date: "2026-04-15",
          category: "Food",
          type: "expense"
        }),
        "2026-04-23"
      )
    ).toThrow(ReceiptScanError);
  });

  it("skips zero / negative / unparseable line item prices without aborting", () => {
    const result = parseGeminiReceiptResponse(
      JSON.stringify({
        merchant_name: "Big Pharmacy",
        total_amount: 180,
        date: "2026-03-10",
        category: "Healthcare",
        type: "expense",
        line_items: [
          { name: "RIVAXORED 20MG", price: 120 },
          { name: "BIOMOLHFA INHALER", price: 60 },
          { name: "Tax", price: 0 },
          { name: "Discount", price: -5 },
          { name: "Mystery", price: "n/a" }
        ]
      }),
      "2026-04-23"
    );

    expect(result.totalAmount).toBe(180);
    expect(result.items).toEqual([
      { name: "RIVAXORED 20MG", price: 120 },
      { name: "BIOMOLHFA INHALER", price: 60 }
    ]);
  });

  it("parses RM-prefixed thousands totals", () => {
    const result = parseGeminiReceiptResponse(
      JSON.stringify({
        merchant_name: "Big Buy",
        total_amount: "RM 1,234.56",
        date: "2026-04-15",
        category: "Shopping",
        type: "expense"
      }),
      "2026-04-23"
    );

    expect(result.totalAmount).toBe(1234.56);
  });

  it("parses EU-style comma decimal totals", () => {
    const result = parseGeminiReceiptResponse(
      JSON.stringify({
        merchant_name: "Cafe",
        total_amount: "MYR 180,00",
        date: "2026-04-15",
        category: "Food",
        type: "expense"
      }),
      "2026-04-23"
    );

    expect(result.totalAmount).toBe(180);
  });
});
