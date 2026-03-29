import { StyleSheet, Text, View } from "react-native";

import { LineChartView } from "../components/LineChartView";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { useResponsive } from "../hooks/useResponsive";
import { useFinanceStore } from "../store/useFinanceStore";
import { getMonthlySummaries, getTrendSeries } from "../utils/finance";

export function AnalyticsScreen() {
  const { transactions } = useFinanceStore();
  const { isDesktop } = useResponsive();
  const summaries = getMonthlySummaries(transactions);
  const expenseTrend = getTrendSeries(summaries, "totalExpense");
  const savingsTrend = getTrendSeries(summaries, "savings");
  const savingsRateTrend = getTrendSeries(summaries, "savingsRate").map((item) => ({
    ...item,
    value: item.value * 100
  }));

  return (
    <ScreenContainer>
      <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
        <SectionCard
          title="Expense Trend"
          subtitle="Monthly expense totals over time"
          style={styles.flexCard}
        >
          <LineChartView data={expenseTrend} color="#b33b2e" />
        </SectionCard>

        <SectionCard title="Savings Trend" subtitle="Monthly savings movement" style={styles.flexCard}>
          <LineChartView data={savingsTrend} color="#1f7a5a" />
        </SectionCard>
      </View>

      <SectionCard title="Savings Rate Trend" subtitle="Percentage of income left after expenses">
        {savingsRateTrend.length >= 2 ? (
          <LineChartView data={savingsRateTrend} color="#365c8d" suffix="%" />
        ) : (
          <Text style={styles.empty}>Log another month of data to unlock the trend line.</Text>
        )}
      </SectionCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  layout: {
    gap: 16
  },
  layoutDesktop: {
    flexDirection: "row"
  },
  flexCard: {
    flex: 1
  },
  empty: {
    color: "#726658"
  }
});
