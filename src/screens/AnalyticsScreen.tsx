import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import {
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
  TriangleAlert
} from "lucide-react-native";

import { BarComparisonChart } from "../components/BarComparisonChart";
import { CategoryBreakdownList } from "../components/CategoryBreakdownList";
import { LineChartView } from "../components/LineChartView";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { useFinanceInsights } from "../hooks/useFinanceInsights";
import { theme } from "../theme";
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
  getTrendSeries,
  percentageLabel
} from "../utils/finance";

const RANGE_OPTIONS: { key: AnalyticsRange; label: string }[] = [
  { key: "3M", label: "3M" },
  { key: "6M", label: "6M" },
  { key: "12M", label: "12M" },
  { key: "ALL", label: "All" }
];

export function AnalyticsScreen() {
  const { transactions } = useFinanceStore();
  const { isDesktop, isMobile } = useResponsive();
  const { data, isLoading, error, refresh } = useFinanceInsights();
  const [range, setRange] = useState<AnalyticsRange>("6M");

  const allSummaries = useMemo(() => getMonthlySummaries(transactions), [transactions]);

  const rangedSummaries = useMemo(
    () => filterSummariesByRange(allSummaries, range),
    [allSummaries, range]
  );

  const previousSummaries = useMemo(() => {
    if (range === "ALL" || rangedSummaries.length === 0) {
      return [] as typeof allSummaries;
    }
    const startIndex = Math.max(0, allSummaries.length - rangedSummaries.length * 2);
    const endIndex = allSummaries.length - rangedSummaries.length;
    return allSummaries.slice(startIndex, endIndex);
  }, [allSummaries, range, rangedSummaries.length]);

  const periodKpis = useMemo(
    () => getPeriodKpis(rangedSummaries, previousSummaries),
    [previousSummaries, rangedSummaries]
  );

  const incomeVsExpense = useMemo(
    () => getIncomeExpenseBarSeries(rangedSummaries),
    [rangedSummaries]
  );

  const savingsTrend = useMemo(
    () => getTrendSeries(rangedSummaries, "savings"),
    [rangedSummaries]
  );

  const savingsRateTrend = useMemo(
    () =>
      getTrendSeries(rangedSummaries, "savingsRate").map((item) => ({
        ...item,
        value: Number((item.value * 100).toFixed(1))
      })),
    [rangedSummaries]
  );

  const topCategories = useMemo(
    () =>
      getTopCategoriesInRange(
        transactions,
        rangedSummaries.map((summary) => summary.month),
        6
      ),
    [rangedSummaries, transactions]
  );

  const hasData = rangedSummaries.length > 0;
  const lastMonthLabel = hasData
    ? formatMonthLabel(rangedSummaries[rangedSummaries.length - 1].month)
    : "";
  const widthOffset = isDesktop ? 320 : isMobile ? 110 : 200;

  return (
    <ScreenContainer>
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={styles.heroHeaderLeft}>
            <Text style={styles.heroKicker}>Analytics</Text>
            <Text style={styles.heroTitle}>Money in motion</Text>
            <Text style={styles.heroSubtitle}>
              {hasData
                ? `Reviewing ${rangedSummaries.length} month${rangedSummaries.length === 1 ? "" : "s"} of activity ending ${lastMonthLabel}.`
                : "Log some transactions to populate your analytics view."}
            </Text>
          </View>

          <View style={styles.rangeRow}>
            {RANGE_OPTIONS.map((option) => {
              const isActive = option.key === range;
              return (
                <Pressable
                  key={option.key}
                  onPress={() => setRange(option.key)}
                  style={[styles.rangePill, isActive && styles.rangePillActive]}
                >
                  <Text
                    style={[styles.rangePillLabel, isActive && styles.rangePillLabelActive]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <KpiTile
            label="Avg expense"
            value={formatCurrency(periodKpis.avgExpense)}
            delta={periodKpis.expenseDelta}
            deltaInverse
          />
          <KpiTile
            label="Avg savings"
            value={formatCurrency(periodKpis.avgSavings)}
            delta={periodKpis.savingsDelta}
          />
          <KpiTile
            label="Savings rate"
            value={percentageLabel(periodKpis.avgSavingsRate)}
          />
          <KpiTile
            label="Best month"
            value={periodKpis.bestMonth ? formatMonthLabel(periodKpis.bestMonth.month) : "—"}
            footnote={
              periodKpis.bestMonth ? formatCurrency(periodKpis.bestMonth.savings) : undefined
            }
          />
        </View>
      </View>

      <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
        <SectionCard
          title="Income vs Expense"
          subtitle="Compare what comes in against what goes out for each month in range."
          style={isDesktop ? styles.flexCard : undefined}
        >
          <BarComparisonChart data={incomeVsExpense} widthOffset={widthOffset} />
        </SectionCard>

        <SectionCard
          title="Net Savings Trend"
          subtitle="Monthly savings shaped as an area to highlight momentum."
          style={isDesktop ? styles.flexCard : undefined}
        >
          {savingsTrend.length >= 2 ? (
            <LineChartView
              data={savingsTrend}
              color={theme.colors.success}
              variant="area"
              height={180}
              widthOffset={widthOffset}
            />
          ) : (
            <Text style={styles.empty}>Log another month of data to unlock the savings trend.</Text>
          )}
        </SectionCard>
      </View>

      <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
        <SectionCard
          title="Top Spending Categories"
          subtitle="Where the money goes across the selected period."
          style={isDesktop ? styles.flexCard : undefined}
        >
          <CategoryBreakdownList data={topCategories} />
        </SectionCard>

        <SectionCard
          title="Savings Rate"
          subtitle="Percentage of income kept after expenses, month by month."
          style={isDesktop ? styles.flexCard : undefined}
        >
          {savingsRateTrend.length >= 2 ? (
            <LineChartView
              data={savingsRateTrend}
              color={theme.colors.primary}
              suffix="%"
              variant="area"
              height={180}
              widthOffset={widthOffset}
            />
          ) : (
            <Text style={styles.empty}>Log another month of data to unlock the trend line.</Text>
          )}
        </SectionCard>
      </View>

      <SectionCard
        title="AI Insights"
        subtitle="Gemini-generated commentary on your current spending and savings patterns."
      >
        <View style={styles.conciergeCard}>
          <View style={styles.conciergeHeader}>
            <View style={styles.conciergeHeaderLeft}>
              <Sparkles color={theme.colors.primary} size={20} strokeWidth={2.2} />
              <Text style={styles.conciergeTitle}>Concierge Insights</Text>
            </View>
            <Pressable onPress={refresh} style={styles.refreshButton} disabled={isLoading}>
              <RefreshCw color={theme.colors.primary} size={16} strokeWidth={2.2} />
              <Text style={styles.refreshButtonLabel}>Refresh</Text>
            </Pressable>
          </View>

          {isLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={theme.colors.primary} size="small" />
              <Text style={styles.loadingText}>Generating AI analytics...</Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorCard}>
              <TriangleAlert color={theme.colors.danger} size={18} strokeWidth={2.1} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {data ? (
            <View style={styles.insightList}>
              {data.analyticsInsights.map((insight) => (
                <View key={insight} style={styles.insightRow}>
                  <Text style={styles.insightBullet}>•</Text>
                  <Text style={styles.insightText}>{insight}</Text>
                </View>
              ))}

              {data.warnings.length ? (
                <View style={styles.warningSection}>
                  <Text style={styles.warningTitle}>Watchouts</Text>
                  {data.warnings.map((warning) => (
                    <View key={warning} style={styles.warningPill}>
                      <Text style={styles.warningText}>{warning}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </SectionCard>
    </ScreenContainer>
  );
}

type KpiTileProps = {
  label: string;
  value: string;
  delta?: number;
  deltaInverse?: boolean;
  footnote?: string;
};

function KpiTile({ label, value, delta, deltaInverse = false, footnote }: KpiTileProps) {
  const hasDelta = typeof delta === "number" && Number.isFinite(delta) && delta !== 0;
  const isPositiveDelta = (delta ?? 0) > 0;
  const isGood = deltaInverse ? !isPositiveDelta : isPositiveDelta;
  const tone = isGood ? theme.colors.success : theme.colors.danger;
  const Icon = isPositiveDelta ? ArrowUpRight : ArrowDownRight;

  return (
    <View style={styles.kpiTile}>
      <Text style={styles.kpiLabel}>{label.toUpperCase()}</Text>
      <Text style={styles.kpiValue}>{value}</Text>
      {hasDelta ? (
        <View style={[styles.kpiDelta, { backgroundColor: `${tone}1A` }]}>
          <Icon color={tone} size={12} strokeWidth={2.4} />
          <Text style={[styles.kpiDeltaText, { color: tone }]}>
            {Math.abs((delta ?? 0) * 100).toFixed(1)}% vs prior
          </Text>
        </View>
      ) : footnote ? (
        <Text style={styles.kpiFootnote}>{footnote}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.xxl,
    padding: 24,
    gap: 22,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    ...theme.shadows.executive
  },
  heroHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap"
  },
  heroHeaderLeft: {
    flex: 1,
    minWidth: 200,
    gap: 4
  },
  heroKicker: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    color: theme.colors.primary,
    textTransform: "uppercase",
    letterSpacing: 1.6,
    fontWeight: "700"
  },
  heroTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.text,
    letterSpacing: -0.4
  },
  heroSubtitle: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.textMuted
  },
  rangeRow: {
    flexDirection: "row",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.pill,
    padding: 4,
    gap: 4
  },
  rangePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radii.pill
  },
  rangePillActive: {
    backgroundColor: theme.colors.primary
  },
  rangePillLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textMuted
  },
  rangePillLabelActive: {
    color: theme.colors.surface
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  kpiTile: {
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 140,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 6
  },
  kpiLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    color: theme.colors.textSubtle,
    letterSpacing: 1.1,
    fontWeight: "700"
  },
  kpiValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.text
  },
  kpiDelta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radii.pill
  },
  kpiDeltaText: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 11,
    fontWeight: "700"
  },
  kpiFootnote: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 11,
    color: theme.colors.textSubtle
  },
  conciergeCard: {
    backgroundColor: "rgba(70, 94, 144, 0.05)",
    borderRadius: theme.radii.xl,
    borderWidth: 1,
    borderColor: "rgba(174, 198, 255, 0.45)",
    padding: 22,
    gap: 16
  },
  conciergeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap"
  },
  conciergeHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1
  },
  conciergeTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.2
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: "rgba(174, 198, 255, 0.7)"
  },
  refreshButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: "700"
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  loadingText: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: 18,
    padding: 12
  },
  errorText: {
    flex: 1,
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.danger,
    lineHeight: 18
  },
  insightList: {
    gap: 10
  },
  insightRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 14,
    ...theme.shadows.soft
  },
  insightBullet: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontSize: 16,
    lineHeight: 20,
    marginTop: 1
  },
  insightText: {
    flex: 1,
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.text,
    lineHeight: 20
  },
  warningSection: {
    gap: 8,
    marginTop: 2
  },
  warningTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontWeight: "800"
  },
  warningPill: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: theme.colors.warningSoft
  },
  warningText: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.warning,
    lineHeight: 18
  },
  layout: {
    gap: 20
  },
  layoutDesktop: {
    flexDirection: "row"
  },
  flexCard: {
    flex: 1
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  }
});
