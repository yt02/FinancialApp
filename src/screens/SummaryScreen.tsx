import { StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { useFinanceStore } from "../store/useFinanceStore";
import { formatMonthLabel } from "../utils/date";
import { formatCurrency, getMonthlySummaries, percentageLabel } from "../utils/finance";

export function SummaryScreen() {
  const { transactions } = useFinanceStore();
  const summaries = getMonthlySummaries(transactions).sort((left, right) =>
    right.month.localeCompare(left.month)
  );

  return (
    <ScreenContainer>
      <SectionCard title="Monthly Summary" subtitle="Income, expense, savings, and savings rate by month.">
        <View style={styles.list}>
          {summaries.length ? (
            summaries.map((summary) => (
              <View key={summary.month} style={styles.row}>
                <View style={styles.rowHead}>
                  <Text style={styles.month}>{formatMonthLabel(summary.month)}</Text>
                  <Text
                    style={[
                      styles.status,
                      summary.savings >= 0 ? styles.positive : styles.negative
                    ]}
                  >
                    {summary.savings >= 0 ? "Healthy" : "Overspending"}
                  </Text>
                </View>
                <Text style={styles.meta}>Income {formatCurrency(summary.totalIncome)}</Text>
                <Text style={styles.meta}>Expense {formatCurrency(summary.totalExpense)}</Text>
                <Text style={styles.meta}>Savings {formatCurrency(summary.savings)}</Text>
                <Text style={styles.meta}>Savings Rate {percentageLabel(summary.savingsRate)}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>Monthly summaries will appear after your first transaction.</Text>
          )}
        </View>
      </SectionCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12
  },
  row: {
    backgroundColor: "#f7f2ea",
    borderRadius: 18,
    padding: 14,
    gap: 4
  },
  rowHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  month: {
    color: "#1f1a15",
    fontWeight: "800",
    fontSize: 16
  },
  status: {
    fontWeight: "800"
  },
  meta: {
    color: "#6b5f52"
  },
  positive: {
    color: "#1f7a5a"
  },
  negative: {
    color: "#b33b2e"
  },
  empty: {
    color: "#726658"
  }
});
