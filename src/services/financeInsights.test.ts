import { FinanceInsightError, parseFinanceInsightResponse } from "./financeInsights";

describe("parseFinanceInsightResponse", () => {
  it("parses a valid JSON response", () => {
    const result = parseFinanceInsightResponse(
      JSON.stringify({
        summary_text: "April spending stayed below income and savings remained positive.",
        analytics_insights: [
          "Housing remained the largest expense category.",
          "Savings improved versus the previous month.",
          "Food spending stayed moderate."
        ],
        warnings: ["Transport spend is rising faster than the recent average."]
      })
    );

    expect(result.summaryText).toContain("April spending");
    expect(result.analyticsInsights).toHaveLength(3);
    expect(result.warnings[0]).toContain("Transport");
  });

  it("strips markdown fences before parsing", () => {
    const result = parseFinanceInsightResponse(
      "```json\n{\"summary_text\":\"Healthy month overall.\",\"analytics_insights\":[\"Savings rate improved.\",\"Expenses stayed controlled.\"],\"warnings\":[]}\n```"
    );

    expect(result.summaryText).toBe("Healthy month overall.");
    expect(result.warnings).toEqual([]);
  });

  it("throws when summary is missing", () => {
    expect(() =>
      parseFinanceInsightResponse(
        JSON.stringify({
          analytics_insights: ["Insight one", "Insight two"],
          warnings: []
        })
      )
    ).toThrow(FinanceInsightError);
  });
});
