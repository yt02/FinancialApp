import { useMemo } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import {
  ArrowDownRight,
  ArrowUpRight,
  PiggyBank,
  RefreshCw,
  Sparkles,
  TrendingUp,
  TriangleAlert
} from "lucide-react-native";

import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { useFinanceInsights } from "../hooks/useFinanceInsights";
import { useResponsive } from "../hooks/useResponsive";
import { useTheme } from "../providers/ThemeProvider";
import { useFinanceStore } from "../store/useFinanceStore";
import { formatMonthLabel } from "../utils/date";
import { formatCurrency, getMonthlySummaries, percentageLabel } from "../utils/finance";

export function SummaryScreen() {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { transactions } = useFinanceStore();
  const { data, isLoading, status, error, generate, refresh } = useFinanceInsights();
  const { isDesktop } = useResponsive();
  const summaries = useMemo(
    () =>
      getMonthlySummaries(transactions).sort((left, right) =>
        right.month.localeCompare(left.month)
      ),
    [transactions]
  );

  const rollup = useMemo(() => {
    if (!summaries.length) {
      return {
        totalIncome: 0,
        totalExpense: 0,
        netSavings: 0,
        avgSavingsRate: 0,
        bestMonth: null as string | null
      };
    }
    const totalIncome = summaries.reduce((sum, s) => sum + s.totalIncome, 0);
    const totalExpense = summaries.reduce((sum, s) => sum + s.totalExpense, 0);
    const avgSavingsRate =
      summaries.reduce((sum, s) => sum + s.savingsRate, 0) / summaries.length;
    const best = summaries.reduce((top, current) =>
      current.savings > top.savings ? current : top
    );
    return {
      totalIncome,
      totalExpense,
      netSavings: totalIncome - totalExpense,
      avgSavingsRate,
      bestMonth: best.month
    };
  }, [summaries]);

  return (
    <ScreenContainer>
      <SectionCard
        title="AI Summary"
        subtitle="Gemini-generated monthly narrative and risk callouts based on your current finance data."
      >
        <View style={styles.conciergeCard}>
          <View style={styles.conciergeHeader}>
            <View style={styles.conciergeHeaderLeft}>
              <Sparkles color={theme.colors.primary} size={20} strokeWidth={2.2} />
              <Text style={styles.conciergeTitle}>Concierge Insights</Text>
            </View>
            {data ? (
              <Pressable
                onPress={refresh}
                style={styles.refreshButton}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityLabel="Refresh AI insights"
              >
                <RefreshCw color={theme.colors.primary} size={16} strokeWidth={2.2} />
                <Text style={styles.refreshButtonLabel}>Refresh</Text>
              </Pressable>
            ) : null}
          </View>

          {status === "idle" ? (
            <View style={styles.idleState}>
              <Text style={styles.idleText}>
                AI insights are generated on demand to save API quota. Tap below when you're ready.
              </Text>
              <Pressable
                onPress={generate}
                style={styles.generateButton}
                accessibilityRole="button"
                accessibilityLabel="Generate AI financial insights"
              >
                <Sparkles color={theme.colors.surface} size={16} strokeWidth={2.2} />
                <Text style={styles.generateButtonLabel}>Generate Insights</Text>
              </Pressable>
            </View>
          ) : null}

          {isLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={theme.colors.primary} size="small" />
              <Text style={styles.loadingText}>Generating AI summary...</Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorCard}>
              <TriangleAlert color={theme.colors.danger} size={18} strokeWidth={2.1} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {data ? (
            <View style={styles.aiContent}>
              <Text style={styles.conciergeNarrative}>&ldquo;{data.summaryText}&rdquo;</Text>

              {data.warnings.length ? (
                <View style={styles.warningWrap}>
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

      <SectionCard
        title="Monthly Summary"
        subtitle="Side-by-side income, expense, and savings performance for every tracked month."
      >
        {summaries.length ? (
          <>
            <View style={styles.rollupGrid}>
              <RollupTile
                icon={<TrendingUp color={theme.colors.success} size={16} strokeWidth={2.2} />}
                label="Net Savings"
                value={formatCurrency(rollup.netSavings)}
                tone={rollup.netSavings >= 0 ? "positive" : "negative"}
              />
              <RollupTile
                icon={<PiggyBank color={theme.colors.primary} size={16} strokeWidth={2.2} />}
                label="Avg Savings Rate"
                value={percentageLabel(rollup.avgSavingsRate)}
                tone="neutral"
              />
              <RollupTile
                icon={<ArrowUpRight color={theme.colors.success} size={16} strokeWidth={2.2} />}
                label="Total Income"
                value={formatCurrency(rollup.totalIncome)}
                tone="neutral"
              />
              <RollupTile
                icon={<ArrowDownRight color={theme.colors.danger} size={16} strokeWidth={2.2} />}
                label="Total Expense"
                value={formatCurrency(rollup.totalExpense)}
                tone="neutral"
              />
            </View>

            <View style={[styles.monthGrid, isDesktop && styles.monthGridDesktop]}>
              {summaries.map((summary) => {
                const totalFlow = summary.totalIncome + summary.totalExpense;
                const incomeShare =
                  totalFlow > 0 ? summary.totalIncome / totalFlow : 0.5;
                const savingsRatePct = Math.max(
                  0,
                  Math.min(100, summary.savingsRate * 100)
                );
                const isBest =
                  rollup.bestMonth === summary.month && summary.savings > 0;

                return (
                  <View key={summary.month} style={styles.monthCard}>
                    <View style={styles.monthHead}>
                      <View style={styles.monthTitleWrap}>
                        <Text style={styles.monthTitle}>
                          {formatMonthLabel(summary.month)}
                        </Text>
                        {isBest ? (
                          <View style={styles.bestBadge}>
                            <Text style={styles.bestBadgeLabel}>Top month</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.status,
                          summary.savings >= 0 ? styles.positiveBadge : styles.negativeBadge
                        ]}
                      >
                        {summary.savings >= 0 ? "Healthy" : "Overspending"}
                      </Text>
                    </View>

                    <View style={styles.savingsBlock}>
                      <Text style={styles.savingsLabel}>Savings</Text>
                      <Text
                        style={[
                          styles.savingsValue,
                          summary.savings >= 0 ? styles.positiveText : styles.negativeText
                        ]}
                      >
                        {formatCurrency(summary.savings)}
                      </Text>
                    </View>

                    <View style={styles.flowRow}>
                      <View style={styles.flowCell}>
                        <View style={styles.flowLabelWrap}>
                          <ArrowUpRight
                            color={theme.colors.success}
                            size={12}
                            strokeWidth={2.4}
                          />
                          <Text style={styles.flowLabel}>Income</Text>
                        </View>
                        <Text style={[styles.flowValue, styles.positiveText]}>
                          {formatCurrency(summary.totalIncome)}
                        </Text>
                      </View>
                      <View style={styles.flowDivider} />
                      <View style={styles.flowCell}>
                        <View style={styles.flowLabelWrap}>
                          <ArrowDownRight
                            color={theme.colors.danger}
                            size={12}
                            strokeWidth={2.4}
                          />
                          <Text style={styles.flowLabel}>Expense</Text>
                        </View>
                        <Text style={[styles.flowValue, styles.negativeText]}>
                          {formatCurrency(summary.totalExpense)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.ratioTrack}>
                      <View
                        style={[
                          styles.ratioIncome,
                          { flex: Math.max(incomeShare, 0.02) }
                        ]}
                      />
                      <View
                        style={[
                          styles.ratioExpense,
                          { flex: Math.max(1 - incomeShare, 0.02) }
                        ]}
                      />
                    </View>

                    <View style={styles.rateBlock}>
                      <View style={styles.rateHead}>
                        <Text style={styles.rateLabel}>Savings Rate</Text>
                        <Text
                          style={[
                            styles.rateValue,
                            summary.savingsRate >= 0
                              ? styles.positiveText
                              : styles.negativeText
                          ]}
                        >
                          {percentageLabel(summary.savingsRate)}
                        </Text>
                      </View>
                      <View style={styles.rateTrack}>
                        <View
                          style={[
                            styles.rateFill,
                            {
                              width: `${savingsRatePct}%`,
                              backgroundColor:
                                summary.savingsRate >= 0
                                  ? theme.colors.success
                                  : theme.colors.danger
                            }
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        ) : (
          <Text style={styles.empty}>
            Monthly summaries will appear after your first transaction.
          </Text>
        )}
      </SectionCard>
    </ScreenContainer>
  );
}

function RollupTile({
  icon,
  label,
  value,
  tone
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "positive" | "negative" | "neutral";
}) {
  const { theme } = useTheme();
  const styles = createStyles(theme);
  return (
    <View style={styles.rollupTile}>
      <View style={styles.rollupTileHead}>
        {icon}
        <Text style={styles.rollupLabel}>{label}</Text>
      </View>
      <Text
        style={[
          styles.rollupValue,
          tone === "positive" && styles.positiveText,
          tone === "negative" && styles.negativeText
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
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
  conciergeNarrative: {
    fontFamily: "IBMPlexSans_400Regular",
    fontStyle: "italic",
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 22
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
  aiContent: {
    gap: 12
  },
  warningWrap: {
    gap: 8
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
  rollupGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  rollupTile: {
    flex: 1,
    minWidth: 150,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8
  },
  rollupTileHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  rollupLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    color: theme.colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontWeight: "700"
  },
  rollupValue: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "800"
  },
  monthGrid: {
    flexDirection: "column",
    gap: 14
  },
  monthGridDesktop: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14
  },
  monthCard: {
    flex: 1,
    minWidth: 280,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.xl,
    padding: 18,
    gap: 14,
    ...theme.shadows.soft
  },
  monthHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10
  },
  monthTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    flexWrap: "wrap"
  },
  monthTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontWeight: "800",
    fontSize: 17
  },
  bestBadge: {
    backgroundColor: theme.colors.primaryTint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: "rgba(174, 198, 255, 0.6)"
  },
  bestBadgeLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontSize: 9,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    fontWeight: "800"
  },
  status: {
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "800",
    fontSize: 10,
    letterSpacing: 1,
    textTransform: "uppercase",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
    overflow: "hidden"
  },
  positiveBadge: {
    color: theme.colors.success,
    backgroundColor: theme.colors.successSoft
  },
  negativeBadge: {
    color: theme.colors.danger,
    backgroundColor: theme.colors.dangerSoft
  },
  savingsBlock: {
    gap: 2
  },
  savingsLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    fontWeight: "700"
  },
  savingsValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 26,
    lineHeight: 30,
    fontWeight: "900"
  },
  flowRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  flowCell: {
    flex: 1,
    gap: 4
  },
  flowDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: theme.colors.border,
    marginHorizontal: 12
  },
  flowLabelWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  flowLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontSize: 10,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    fontWeight: "700"
  },
  flowValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    fontWeight: "800"
  },
  ratioTrack: {
    flexDirection: "row",
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    backgroundColor: theme.colors.backgroundMuted
  },
  ratioIncome: {
    backgroundColor: theme.colors.success
  },
  ratioExpense: {
    backgroundColor: theme.colors.danger
  },
  rateBlock: {
    gap: 8
  },
  rateHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  rateLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    fontWeight: "700"
  },
  rateValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 14,
    fontWeight: "800"
  },
  rateTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: theme.colors.backgroundMuted
  },
  rateFill: {
    height: "100%",
    borderRadius: 3
  },
  positiveText: {
    color: theme.colors.success
  },
  negativeText: {
    color: theme.colors.danger
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  },
  idleState: {
    gap: 14,
    paddingVertical: 8
  },
  idleText: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 21
  },
  generateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: theme.colors.primary
  },
  generateButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontSize: 14,
    fontWeight: "700"
  }
});
