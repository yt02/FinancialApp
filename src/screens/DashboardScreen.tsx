import { useMemo, useState } from "react";
import { StyleSheet, View, Text, Pressable } from "react-native";
import { TrendingUp, TrendingDown, Landmark } from "lucide-react-native";
import { useTheme } from "../providers/ThemeProvider";

import { CategoryInsightsPanel } from "../components/dashboard/CategoryInsightsPanel";
import { GoogleSyncCard } from "../components/dashboard/GoogleSyncCard";
import { WeeklyActivityCard } from "../components/dashboard/WeeklyActivityCard";
import { KPICard } from "../components/KPICard";
import { MonthPicker } from "../components/MonthPicker";
import { ScreenContainer } from "../components/ScreenContainer";
import { InvestmentsModal } from "../components/InvestmentsModal";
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
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { isDesktop } = useResponsive();
  const { selectedMonth, setSelectedMonth, transactions, budgets, investments } = useFinanceStore();
  const sync = useGoogleSync();
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);

  const months = useMemo(
    () =>
      Array.from(
        new Set([
          selectedMonth,
          ...transactions.map((t) => getMonthKey(t.date)),
          ...investments.map((inv) => getMonthKey(inv.date))
        ])
      ).sort(),
    [transactions, investments, selectedMonth]
  );
  const availableMonths = months.length ? months : [selectedMonth];

  const kpis = useMemo(
    () => getKpis(transactions, investments, selectedMonth),
    [transactions, investments, selectedMonth]
  );
  const categorySpend = useMemo(
    () => getCategorySpend(transactions, selectedMonth),
    [transactions, selectedMonth]
  );
  const insights = useMemo(
    () => getInsightData(transactions, budgets, investments, selectedMonth),
    [transactions, budgets, investments, selectedMonth]
  );

  // Portfolio aggregates
  const totalPrincipal = useMemo(
    () => investments.reduce((sum, inv) => sum + inv.initialValue, 0),
    [investments]
  );
  const totalCurrentValue = useMemo(
    () => investments.reduce((sum, inv) => sum + inv.currentValue, 0),
    [investments]
  );
  const netReturn = totalCurrentValue - totalPrincipal;
  const returnPercentage = totalPrincipal > 0 ? (netReturn / totalPrincipal) * 100 : 0;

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

      {/* Investments Portfolio Card */}
      <View style={styles.portfolioCard}>
        <View style={styles.portfolioHeader}>
          <View style={styles.portfolioTitleWrap}>
            <Landmark size={20} color={theme.colors.primary} strokeWidth={2.2} />
            <View>
              <Text style={styles.portfolioTitle}>Investments Portfolio</Text>
              <Text style={styles.portfolioSubtitle}>Real-time valuation of your investment assets</Text>
            </View>
          </View>
          <Pressable style={styles.portfolioManageBtn} onPress={() => setPortfolioModalOpen(true)}>
            <Text style={styles.portfolioManageBtnText}>Manage Portfolio</Text>
          </Pressable>
        </View>

        <View style={styles.portfolioMetrics}>
          <View style={styles.portfolioMetric}>
            <Text style={styles.portfolioMetricLabel}>TOTAL VALUE</Text>
            <Text style={styles.portfolioMetricValue}>{formatCurrency(totalCurrentValue)}</Text>
          </View>
          <View style={styles.portfolioMetric}>
            <Text style={styles.portfolioMetricLabel}>INVESTED PRINCIPAL</Text>
            <Text style={styles.portfolioMetricValue}>{formatCurrency(totalPrincipal)}</Text>
          </View>
          <View style={styles.portfolioMetric}>
            <Text style={styles.portfolioMetricLabel}>UNREALIZED RETURN</Text>
            <View style={styles.returnBadgeRow}>
              {netReturn >= 0 ? (
                <TrendingUp size={14} color={theme.colors.success} strokeWidth={2.5} />
              ) : (
                <TrendingDown size={14} color={theme.colors.danger} strokeWidth={2.5} />
              )}
              <Text
                style={[
                  styles.portfolioReturnText,
                  { color: netReturn >= 0 ? theme.colors.success : theme.colors.danger }
                ]}
              >
                {netReturn >= 0 ? "+" : ""}{formatCurrency(netReturn)} ({returnPercentage.toFixed(1)}%)
              </Text>
            </View>
          </View>
        </View>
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

      {/* Portfolio Management Modal */}
      <InvestmentsModal visible={portfolioModalOpen} onClose={() => setPortfolioModalOpen(false)} />
    </ScreenContainer>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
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
  },
  portfolioCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.xl,
    padding: 20,
    gap: 20,
    ...theme.shadows.soft
  },
  portfolioHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12
  },
  portfolioTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  portfolioTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 18,
    color: theme.colors.text,
    fontWeight: "800"
  },
  portfolioSubtitle: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 13,
    color: theme.colors.textSubtle
  },
  portfolioManageBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    ...theme.shadows.soft
  },
  portfolioManageBtnText: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 13,
    color: theme.colors.surface,
    fontWeight: "700"
  },
  portfolioMetrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 16,
    padding: 16
  },
  portfolioMetric: {
    flex: 1,
    minWidth: 120,
    gap: 4
  },
  portfolioMetricLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    color: theme.colors.textSubtle,
    letterSpacing: 1.1
  },
  portfolioMetricValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "700"
  },
  returnBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  portfolioReturnText: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    fontWeight: "700"
  }
});
