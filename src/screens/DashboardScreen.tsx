import { useMemo } from "react";
import { StyleSheet, View, Text } from "react-native";
import { theme } from "../theme";

import { CategoryInsightsPanel } from "../components/dashboard/CategoryInsightsPanel";
import { GoogleSyncCard } from "../components/dashboard/GoogleSyncCard";
import { WeeklyActivityCard } from "../components/dashboard/WeeklyActivityCard";
import { KPICard } from "../components/KPICard";
import { MonthPicker } from "../components/MonthPicker";
import { ScreenContainer } from "../components/ScreenContainer";
import { useGoogleSync } from "../hooks/useGoogleSync";
import { useResponsive } from "../hooks/useResponsive";
import { useFinanceStore } from "../store/useFinanceStore";
import {
  formatCurrency,
  getCategorySpend,
  getInsightData,
  getKpis,
  percentageLabel
} from "../utils/finance";
import { getMonthKey } from "../utils/date";

export function DashboardScreen() {
  const { isDesktop } = useResponsive();
  const { selectedMonth, setSelectedMonth, transactions, budgets } = useFinanceStore();
  const sync = useGoogleSync();

  const months = Array.from(new Set(transactions.map((t) => getMonthKey(t.date)))).sort();
  const availableMonths = months.length ? months : [selectedMonth];

  const kpis = useMemo(
    () => getKpis(transactions, selectedMonth),
    [transactions, selectedMonth]
  );
  const categorySpend = useMemo(
    () => getCategorySpend(transactions, selectedMonth),
    [transactions, selectedMonth]
  );
  const insights = useMemo(
    () => getInsightData(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  return (
    <ScreenContainer>
      {/* Dashboard Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.pageTitle}>Dashboard</Text>
          <Text style={styles.pageSubtitle}>
            Cash flow, budget posture, and sync status in one place.
          </Text>
        </View>
        <MonthPicker
          months={availableMonths}
          selectedMonth={selectedMonth}
          onChange={setSelectedMonth}
        />
      </View>

      {/* Monthly KPI cards */}
      <View style={styles.kpiGrid}>
        <KPICard
          label="Total Income"
          value={formatCurrency(kpis.totalIncome)}
          tone="positive"
          icon="income"
        />
        <KPICard
          label="Total Expense"
          value={formatCurrency(kpis.totalExpense)}
          tone="negative"
          icon="expense"
        />
        <KPICard
          label="Savings"
          value={formatCurrency(kpis.savings)}
          tone={kpis.savings >= 0 ? "info" : "negative"}
          icon="savings"
        />
        <KPICard
          label="Savings Rate"
          value={percentageLabel(kpis.savingsRate)}
          tone={kpis.savingsRate >= 0 ? "positive" : "negative"}
          icon="rate"
        />
      </View>

      {/* Weekly bar chart */}
      <WeeklyActivityCard transactions={transactions} />

      {/* Pie chart + insight rows */}
      <CategoryInsightsPanel
        categorySpend={categorySpend}
        insights={insights}
        isDesktop={isDesktop}
      />

      {/* Google Sheets sync panel */}
      <GoogleSyncCard {...sync} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginBottom: 8,
    flexWrap: "wrap",
    gap: 16
  },
  headerCopy: {
    gap: 4
  },
  pageTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 32,
    color: theme.colors.text,
    letterSpacing: -0.5
  },
  pageSubtitle: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 15,
    color: theme.colors.textSubtle
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16
  }
});
