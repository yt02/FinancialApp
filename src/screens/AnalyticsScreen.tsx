import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  Trophy
} from "lucide-react-native";

import { CategoryBreakdownList } from "../components/CategoryBreakdownList";
import { LineChartView } from "../components/LineChartView";
import { useFinanceInsights } from "../hooks/useFinanceInsights";
import { useTheme } from "../providers/ThemeProvider";
import { useResponsive } from "../hooks/useResponsive";
import { useFinanceStore } from "../store/useFinanceStore";
import { formatMonthLabel } from "../utils/date";
import {
  AnalyticsRange,
  filterSummariesByRange,
  formatCurrency,
  getIncomeExpenseBarSeries,
  getMonthlySummaries,
  getPeriodKpis,
  getTopCategoriesInRange,
  percentageLabel
} from "../utils/finance";

const RANGE_OPTIONS: { key: AnalyticsRange; label: string }[] = [
  { key: "3M", label: "3M" },
  { key: "6M", label: "6M" },
  { key: "12M", label: "12M" },
  { key: "ALL", label: "All" }
];

export function AnalyticsScreen() {
  const { theme, mode } = useTheme();
  const styles = createStyles(theme);

  const { transactions, investments } = useFinanceStore();
  const { isDesktop, isMobile } = useResponsive();
  const { data, isLoading, error, refresh } = useFinanceInsights();
  const [range, setRange] = useState<AnalyticsRange>("6M");

  const allSummaries = useMemo(() => getMonthlySummaries(transactions, investments), [transactions, investments]);
  const rangedSummaries = useMemo(() => filterSummariesByRange(allSummaries, range), [allSummaries, range]);

  const previousSummaries = useMemo(() => {
    if (range === "ALL" || rangedSummaries.length === 0) return [] as typeof allSummaries;
    const startIndex = Math.max(0, allSummaries.length - rangedSummaries.length * 2);
    const endIndex = allSummaries.length - rangedSummaries.length;
    return allSummaries.slice(startIndex, endIndex);
  }, [allSummaries, range, rangedSummaries.length]);

  const periodKpis = useMemo(() => getPeriodKpis(rangedSummaries, previousSummaries), [previousSummaries, rangedSummaries]);
  const incomeVsExpense = useMemo(() => getIncomeExpenseBarSeries(rangedSummaries), [rangedSummaries]);
  
  const spendingData = useMemo(() => incomeVsExpense.map(d => ({ label: d.label, value: d.expense })), [incomeVsExpense]);
  const incomeData = useMemo(() => incomeVsExpense.map(d => ({ label: d.label, value: d.income })), [incomeVsExpense]);

  const topCategories = useMemo(
    () => getTopCategoriesInRange(transactions, rangedSummaries.map(s => s.month), 6),
    [rangedSummaries, transactions]
  );

  const widthOffset = isDesktop ? 320 : isMobile ? 80 : 160;

  const currentMonthSummary = rangedSummaries.length > 0 ? rangedSummaries[rangedSummaries.length - 1] : null;
  const spentThisMonth = currentMonthSummary ? currentMonthSummary.totalExpense : 0;
  const netWorthChange = currentMonthSummary ? currentMonthSummary.savings : 0;

  return (
    <View style={styles.mainWrapper}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroStatBlock}>
            <Text style={styles.heroValue}>{formatCurrency(spentThisMonth).replace("RM ", "RM")}</Text>
            <Text style={styles.heroLabel}>Spent this Month</Text>
          </View>
          <View style={styles.heroStatBlockRight}>
            <Text style={[styles.heroValue, netWorthChange >= 0 ? styles.textGreen : styles.textRed]}>
              {netWorthChange >= 0 ? "+" : ""}{formatCurrency(netWorthChange).replace("RM ", "RM")}
            </Text>
            <Text style={styles.heroLabel}>Net Worth Change</Text>
          </View>
        </View>

        {/* Main Chart Section */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Spending vs. Income Trends</Text>
            <View style={styles.rangeRow}>
              {RANGE_OPTIONS.map((option) => (
                <Pressable
                  key={option.key}
                  onPress={() => setRange(option.key)}
                  style={[styles.rangePill, option.key === range && styles.rangePillActive]}
                >
                  <Text style={[styles.rangePillLabel, option.key === range && styles.rangePillLabelActive]}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          
          <View style={styles.chartContainer}>
            {spendingData.length >= 2 ? (
              <LineChartView
                data={spendingData}
                color="#06B6D4"
                data2={incomeData}
                color2="#A855F7"
                variant="area"
                height={220}
                widthOffset={widthOffset}
              />
            ) : (
              <Text style={styles.empty}>Log more data to see trends.</Text>
            )}
          </View>
          
          {spendingData.length >= 2 && (
            <View style={styles.chartLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: "#06B6D4" }]} />
                <Text style={styles.legendText}>Spending</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: "#A855F7" }]} />
                <Text style={styles.legendText}>Income</Text>
              </View>
            </View>
          )}
        </View>

        {/* Best Month Trophy Card */}
        {periodKpis.bestMonth && (
          <LinearGradient
            colors={
              mode === "dark"
                ? ["#422006", "#271203"]
                : [theme.colors.warningSoft, theme.colors.surface]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.trophyCard}
          >
            <View style={styles.trophyIconWrap}>
              <Trophy color={theme.colors.warning} size={24} />
            </View>
            <View style={styles.trophyContent}>
              <Text style={styles.trophyTitle}>Best Month:</Text>
              <Text style={styles.trophySubtitle}>
                {formatMonthLabel(periodKpis.bestMonth.month)} — {formatCurrency(periodKpis.bestMonth.savings)} Savings
              </Text>
            </View>
          </LinearGradient>
        )}

        {/* KPI Grid without borders */}
        <View style={styles.kpiGrid}>
          <KpiTile label="Avg expense" value={formatCurrency(periodKpis.avgExpense)} delta={periodKpis.expenseDelta} deltaInverse />
          <KpiTile label="Avg savings" value={formatCurrency(periodKpis.avgSavings)} delta={periodKpis.savingsDelta} />
          <KpiTile label="Savings rate" value={percentageLabel(periodKpis.avgSavingsRate)} />
        </View>

        {/* Top Categories */}
        {topCategories.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Top Spending Categories</Text>
            <CategoryBreakdownList data={topCategories} />
          </View>
        )}

        {/* AI Insights */}
        <View style={styles.card}>
          <View style={styles.conciergeHeader}>
            <View style={styles.conciergeHeaderLeft}>
              <Sparkles color={theme.colors.primary} size={20} strokeWidth={2.2} />
              <Text style={styles.cardTitle}>AI Insights</Text>
            </View>
            <Pressable onPress={refresh} style={styles.refreshButton} disabled={isLoading}>
              <RefreshCw color={theme.colors.textMuted} size={16} strokeWidth={2.2} />
            </Pressable>
          </View>

          {isLoading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={theme.colors.primary} size="small" />
              <Text style={styles.loadingText}>Analyzing patterns...</Text>
            </View>
          )}

          {error ? (
            <View style={styles.errorCard}>
              <TriangleAlert color={theme.colors.danger} size={18} strokeWidth={2.1} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {data && (
            <View style={styles.insightList}>
              {data.analyticsInsights.map((insight, idx) => (
                <View key={idx} style={styles.insightRow}>
                  <Text style={styles.insightText}>{insight}</Text>
                </View>
              ))}
              {data.warnings.length > 0 && (
                <View style={styles.warningSection}>
                  <Text style={styles.warningTitle}>Watchouts</Text>
                  {data.warnings.map((warning, idx) => (
                    <View key={idx} style={styles.warningPill}>
                      <Text style={styles.warningText}>{warning}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

      </ScrollView>
    </View>
  );
}

function KpiTile({ label, value, delta, deltaInverse = false }: { label: string; value: string; delta?: number; deltaInverse?: boolean; }) {
  const { theme } = useTheme();
  const styles = createStyles(theme);
  const hasDelta = typeof delta === "number" && Number.isFinite(delta) && delta !== 0;
  const isPositiveDelta = (delta ?? 0) > 0;
  const isGood = deltaInverse ? !isPositiveDelta : isPositiveDelta;
  const tone = isGood ? theme.colors.success : theme.colors.danger;
  const Icon = isPositiveDelta ? ArrowUpRight : ArrowDownRight;

  return (
    <View style={styles.kpiTile}>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
      {hasDelta && (
        <View style={styles.kpiDelta}>
          <Icon color={tone} size={14} strokeWidth={2.4} />
          <Text style={[styles.kpiDeltaText, { color: tone }]}>
            {Math.abs((delta ?? 0) * 100).toFixed(1)}% vs prior
          </Text>
        </View>
      )}
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: "transparent",
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
    gap: 32,
  },
  heroSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginTop: 12,
  },
  heroStatBlock: {
    flex: 1,
  },
  heroStatBlockRight: {
    flex: 1,
    alignItems: "flex-end",
  },
  heroValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 26,
    color: theme.colors.text,
    fontWeight: "800",
    marginBottom: 4,
  },
  textGreen: {
    color: theme.colors.success,
  },
  textRed: {
    color: theme.colors.danger,
  },
  heroLabel: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  chartCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.soft,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    flexWrap: "wrap",
    gap: 12
  },
  chartTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "700",
  },
  rangeRow: {
    flexDirection: "row",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  rangePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  rangePillActive: {
    backgroundColor: theme.colors.surface,
  },
  rangePillLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  rangePillLabelActive: {
    color: theme.colors.text,
  },
  chartContainer: {
    alignItems: "center",
  },
  chartLegend: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 20,
    marginTop: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontFamily: "IBMPlexSans_500Medium",
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    textAlign: "center",
    marginVertical: 20,
  },
  trophyCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    padding: 20,
    gap: 16,
    ...theme.shadows.executive,
  },
  trophyIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(253, 224, 71, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  trophyContent: {
    flex: 1,
  },
  trophyTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 14,
    color: theme.colors.warning,
    marginBottom: 4,
  },
  trophySubtitle: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 15,
    color: theme.colors.text,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  kpiTile: {
    flexGrow: 1,
    flexBasis: 140,
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    padding: 20,
    gap: 6,
    ...theme.shadows.soft,
  },
  kpiValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 22,
    color: theme.colors.text,
    fontWeight: "800",
  },
  kpiLabel: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  kpiDelta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  kpiDeltaText: {
    fontFamily: "IBMPlexSans_500Medium",
    fontSize: 12,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    padding: 20,
    gap: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.soft,
  },
  cardTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 18,
    color: theme.colors.text,
    fontWeight: "800",
  },
  conciergeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  conciergeHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceMuted,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: 16,
    padding: 16,
  },
  errorText: {
    flex: 1,
    fontFamily: "IBMPlexSans_500Medium",
    color: theme.colors.danger,
  },
  insightList: {
    gap: 12,
  },
  insightRow: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 16,
    padding: 16,
  },
  insightText: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.text,
    lineHeight: 22,
  },
  warningSection: {
    marginTop: 8,
    gap: 10,
  },
  warningTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
  },
  warningPill: {
    backgroundColor: theme.colors.warningSoft,
    borderRadius: 12,
    padding: 12,
  },
  warningText: {
    fontFamily: "IBMPlexSans_500Medium",
    color: theme.colors.warning,
  },
});
