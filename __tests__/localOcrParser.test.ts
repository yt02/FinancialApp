import {
  extractTotalAmount,
  extractDate,
  extractMerchantName,
  extractLineItems,
  parseLocalOcrText,
} from "../src/services/localOcrParser";

jest.mock("../src/utils/date", () => ({
  getCurrentDateISO: jest.fn(() => "2026-04-27"),
}));

describe("localOcrParser", () => {
  // -----------------------------------------------------------------------
  // extractTotalAmount
  // -----------------------------------------------------------------------
  describe("extractTotalAmount", () => {
    it("finds a labelled TOTAL with RM prefix", () => {
      const text = [
        "Nasi Lemak       RM 8.00",
        "Teh Tarik        RM 2.50",
        "TOTAL            RM 10.50",
      ].join("\n");
      expect(extractTotalAmount(text, [])).toBe(10.5);
    });

    it("prefers GRAND TOTAL over SUBTOTAL", () => {
      const text = [
        "SUBTOTAL         RM 20.00",
        "SST 6%           RM  1.20",
        "GRAND TOTAL      RM 21.20",
      ].join("\n");
      expect(extractTotalAmount(text, [])).toBe(21.2);
    });

    it("handles JUMLAH (Malay) label", () => {
      const text = "Item A RM5.00\nItem B RM3.00\nJUMLAH RM8.00";
      expect(extractTotalAmount(text, [])).toBe(8);
    });

    it("falls back to largest RM amount when no label found", () => {
      const text = "RM 5.00\nRM 3.50\nRM 12.00";
      expect(extractTotalAmount(text, [])).toBe(12);
    });

    it("falls back to items sum when no RM amounts", () => {
      const items = [
        { name: "A", price: 5.5 },
        { name: "B", price: 4.5 },
      ];
      expect(extractTotalAmount("no amounts here", items)).toBe(10);
    });

    it("falls back to largest decimal as last resort", () => {
      expect(extractTotalAmount("Item 1.00 Tax 0.50 150.25", [])).toBe(150.25);
    });

    it("handles comma-separated thousands", () => {
      const text = "TOTAL RM1,234.56";
      expect(extractTotalAmount(text, [])).toBe(1234.56);
    });
  });

  // -----------------------------------------------------------------------
  // extractLineItems
  // -----------------------------------------------------------------------
  describe("extractLineItems", () => {
    it("extracts items with RM prefix", () => {
      const text = [
        "Coffee Latte    RM 12.50",
        "Roti Canai      RM 3.00",
        "TOTAL           RM 15.50",
      ].join("\n");
      const items = extractLineItems(text);
      expect(items).toHaveLength(2);
      expect(items[0]).toEqual({ name: "Coffee Latte", price: 12.5 });
      expect(items[1]).toEqual({ name: "Roti Canai", price: 3 });
    });

    it("extracts items with implicit price (no RM)", () => {
      const text = [
        "Nasi Goreng          8.50",
        "Milo Ais             3.00",
        "TOTAL               11.50",
      ].join("\n");
      const items = extractLineItems(text);
      expect(items).toHaveLength(2);
      expect(items[0]).toEqual({ name: "Nasi Goreng", price: 8.5 });
      expect(items[1]).toEqual({ name: "Milo Ais", price: 3 });
    });

    it("extracts items with qty x pattern", () => {
      const text = "2 x Roti Canai  RM 6.00\n1 x Teh Tarik RM 2.50";
      const items = extractLineItems(text);
      expect(items).toHaveLength(2);
      expect(items[0]).toEqual({ name: "Roti Canai", price: 6 });
      expect(items[1]).toEqual({ name: "Teh Tarik", price: 2.5 });
    });

    it("skips total/payment lines", () => {
      const text = [
        "Item A   RM 5.00",
        "TOTAL    RM 5.00",
        "CASH     RM 10.00",
        "CHANGE   RM 5.00",
      ].join("\n");
      const items = extractLineItems(text);
      expect(items).toHaveLength(1);
      expect(items[0].name).toBe("Item A");
    });
  });

  // -----------------------------------------------------------------------
  // extractDate
  // -----------------------------------------------------------------------
  describe("extractDate", () => {
    it("extracts YYYY-MM-DD", () => {
      expect(extractDate("Date: 2024-05-12")).toBe("2024-05-12");
    });

    it("extracts DD/MM/YYYY", () => {
      expect(extractDate("25/12/2023")).toBe("2023-12-25");
      expect(extractDate("01-08-2025")).toBe("2025-08-01");
    });

    it("extracts DD MMM YYYY", () => {
      expect(extractDate("15 Aug 2025 14:30")).toBe("2025-08-15");
      expect(extractDate("Date: 2 JAN 2024")).toBe("2024-01-02");
    });
  });

  // -----------------------------------------------------------------------
  // extractMerchantName
  // -----------------------------------------------------------------------
  describe("extractMerchantName", () => {
    it("extracts using prefix", () => {
      expect(extractMerchantName("Merchant Name: Supermarket ABC")).toBe("Supermarket ABC");
      expect(extractMerchantName("Paid to: Target")).toBe("Target");
    });

    it("extracts from the first line", () => {
      expect(extractMerchantName("Coffee Shop\n123 Main St\nTotal RM5.00")).toBe("Coffee Shop");
    });
  });

  // -----------------------------------------------------------------------
  // parseLocalOcrText (integration)
  // -----------------------------------------------------------------------
  describe("parseLocalOcrText", () => {
    it("parses a typical Malaysian receipt", () => {
      const text = [
        "RESTORAN SERI MAHKOTA",
        "15/08/2025  12:30",
        "",
        "Nasi Lemak Special  RM 12.00",
        "Teh Tarik Ais       RM  3.50",
        "Roti Canai 2pc      RM  4.00",
        "",
        "SUBTOTAL            RM 19.50",
        "SST 6%              RM  1.17",
        "TOTAL               RM 20.67",
      ].join("\n");

      const result = parseLocalOcrText(text);
      expect(result.isReliable).toBe(true);
      expect(result.amount).toBe(20.67);
      expect(result.merchantName).toBe("RESTORAN SERI MAHKOTA");
      expect(result.date).toBe("2025-08-15");
      expect(result.items).toBeDefined();
      expect(result.items!.length).toBeGreaterThanOrEqual(3);
    });

    it("returns unreliable if amount is missing", () => {
      const result = parseLocalOcrText("Coffee Shop\n15 Aug 2025\nNo amount here");
      expect(result.isReliable).toBe(false);
      expect(result.date).toBe("2025-08-15");
    });
  });
});
