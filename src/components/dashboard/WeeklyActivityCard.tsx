import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CalendarRange, ChevronLeft, ChevronRight } from "lucide-react-native";

import { SectionCard } from "../SectionCard";
import { useTheme } from "../../providers/ThemeProvider";
import { Transaction } from "../../types/finance";
import {
  addDaysISO,
  formatWeekLabel,
  getCurrentDateISO,
  getCurrentWeekKey,
  getWeekdayShortLabel
} from "../../utils/date";
import {
  formatCurrency,
  getDailyBreakdown,
  getWeeklyKpis
} from "../../utils/finance";
import { useFinanceStore } from "../../store/useFinanceStore";

type Props = {
  transactions: Transaction[];
};

const CHART_BAR_HEIGHT = 120;

function WeeklyStat({
  label,
  value,
  tone
}: {
  label: string;
  value: string;
  tone: "positive" | "negative";
}) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.weeklyStat}>
      <Text style={styles.weeklyStatLabel}>{label}</Text>
      <Text
        style={[
          styles.weeklyStatValue,
          tone === "positive" ? styles.positive : styles.negative
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

export function WeeklyActivityCard({ transactions }: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { investments } = useFinanceStore();
  const currentWeekKey = useMemo(() => getCurrentWeekKey(), []);
  const todayKey = useMemo(() => getCurrentDateISO(), []);
  const [weekOffset, setWeekOffset] = useState(0);

  const weekKey = useMemo(
    () => addDaysISO(currentWeekKey, weekOffset * 7),
    [currentWeekKey, weekOffset]
  );
  const canGoNextWeek = weekOffset < 0;

  const weeklyKpis = useMemo(
    () => getWeeklyKpis(transactions, investments, weekKey),
    [transactions, investments, weekKey]
  );
  const dailyBreakdown = useMemo(
    () => getDailyBreakdown(transactions, weekKey),
    [transactions, weekKey]
  );
  const weeklyDailyMax = useMemo(
    () => dailyBreakdown.reduce((max, day) => Math.max(max, day.expense, day.income), 0),
    [dailyBreakdown]
  );

  return (
    <SectionCard
      title="Weekly Activity"
      subtitle={
        weekOffset === 0
          ? "Quick pulse on the last seven days of activity"
          : "Scrub through past weeks to compare your rhythm"
      }
    >
      {/* Week navigation */}
      <View style={styles.weeklyNav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          onPress={() => setWeekOffset((offset) => offset - 1)}
          style={({ pressed }) => [
            styles.weeklyNavButton,
            pressed && styles.weeklyNavButtonPressed
          ]}
        >
          <ChevronLeft color={theme.colors.primary} size={16} strokeWidth={2.4} />
        </Pressable>

        <View style={styles.weeklyRangePill}>
          <CalendarRange color={theme.colors.primary} size={14} strokeWidth={2.2} />
          <Text style={styles.weeklyRangeLabel}>{formatWeekLabel(weekKey)}</Text>
          {weekOffset === 0 ? (
            <View style={styles.currentDot}>
              <Text style={styles.currentDotLabel}>Now</Text>
            </View>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next week"
          disabled={!canGoNextWeek}
          onPress={() => setWeekOffset((offset) => Math.min(0, offset + 1))}
          style={({ pressed }) => [
            styles.weeklyNavButton,
            !canGoNextWeek && styles.weeklyNavButtonDisabled,
            pressed && canGoNextWeek && styles.weeklyNavButtonPressed
          ]}
        >
          <ChevronRight
            color={canGoNextWeek ? theme.colors.primary : theme.colors.textSubtle}
            size={16}
            strokeWidth={2.4}
          />
        </Pressable>

        {weekOffset !== 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jump to current week"
            onPress={() => setWeekOffset(0)}
            style={({ pressed }) => [
              styles.weeklyTodayButton,
              pressed && styles.weeklyNavButtonPressed
            ]}
          >
            <Text style={styles.weeklyTodayLabel}>Today</Text>
          </Pressable>
        ) : null}
      </View>

      {/* KPI stats */}
      <View style={styles.weeklyStatGrid}>
        <WeeklyStat label="Income" value={formatCurrency(weeklyKpis.totalIncome)} tone="positive" />
        <WeeklyStat label="Expense" value={formatCurrency(weeklyKpis.totalExpense)} tone="negative" />
        <WeeklyStat
          label="Net"
          value={formatCurrency(weeklyKpis.savings)}
          tone={weeklyKpis.savings >= 0 ? "positive" : "negative"}
        />
      </View>

      {/* Chart legend */}
      <View style={styles.chartLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: theme.colors.success }]} />
          <Text style={styles.legendLabel}>Income</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: theme.colors.primary }]} />
          <Text style={styles.legendLabel}>Expense</Text>
        </View>
      </View>

      {/* Daily bar chart */}
      <View style={styles.dailyChart}>
        {dailyBreakdown.map((day) => {
          const incomeHeight =
            weeklyDailyMax > 0 && day.income > 0
              ? Math.max(Math.round((day.income / weeklyDailyMax) * CHART_BAR_HEIGHT), 4)
              : 0;
          const expenseHeight =
            weeklyDailyMax > 0 && day.expense > 0
              ? Math.max(Math.round((day.expense / weeklyDailyMax) * CHART_BAR_HEIGHT), 4)
              : 0;
          const isToday = day.date === todayKey;
          return (
            <View key={day.date} style={styles.dailyColumn}>
              <View style={styles.dailyAmountStack}>
                {day.income > 0 ? (
                  <Text style={[styles.dailyAmount, styles.positive]}>
                    {formatCurrency(day.income)}
                  </Text>
                ) : null}
                {day.expense > 0 ? (
                  <Text style={[styles.dailyAmount, styles.dailyAmountExpense]}>
                    {formatCurrency(day.expense)}
                  </Text>
                ) : null}
                {day.income === 0 && day.expense === 0 ? (
                  <Text style={styles.dailyAmount}>-</Text>
                ) : null}
              </View>
              <View style={styles.dailyBarRow}>
                <View
                  style={[styles.dailyBarFill, styles.dailyBarIncome, { height: incomeHeight }]}
                />
                <View
                  style={[styles.dailyBarFill, styles.dailyBarExpense, { height: expenseHeight }]}
                />
              </View>
              <Text style={[styles.dailyLabel, isToday && styles.dailyLabelToday]}>
                {getWeekdayShortLabel(day.date)}
              </Text>
            </View>
          );
        })}
      </View>

      {weeklyKpis.totalIncome === 0 && weeklyKpis.totalExpense === 0 ? (
        <Text style={styles.weeklyEmpty}>
          {weekOffset === 0
            ? "No transactions logged this week yet. Add entries to see your weekly rhythm."
            : "No transactions were logged during this week."}
        </Text>
      ) : null}
    </SectionCard>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  weeklyNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap"
  },
  weeklyNavButton: {
    width: 32,
    height: 32,
    borderRadius: theme.radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  weeklyNavButtonPressed: {
    backgroundColor: theme.colors.primaryTint
  },
  weeklyNavButtonDisabled: {
    opacity: 0.45
  },
  weeklyTodayButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: "rgba(174, 198, 255, 0.7)"
  },
  weeklyTodayLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4
  },
  weeklyRangePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primaryTint,
    borderWidth: 1,
    borderColor: "rgba(174, 198, 255, 0.55)"
  },
  weeklyRangeLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 12,
    color: theme.colors.primary,
    fontWeight: "800",
    letterSpacing: 0.3
  },
  currentDot: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radii.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginLeft: 2
  },
  currentDotLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  weeklyStatGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 12
  },
  weeklyStat: {
    flex: 1,
    minWidth: 120,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6
  },
  weeklyStatLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    color: theme.colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1.3,
    fontWeight: "700"
  },
  weeklyStatValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "800"
  },
  chartLegend: {
    flexDirection: "row",
    gap: 16,
    marginTop: 16,
    marginBottom: 4
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3
  },
  legendLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase"
  },
  dailyChart: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    marginTop: 4,
    paddingTop: 8,
    paddingBottom: 4,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSoft
  },
  dailyColumn: {
    flex: 1,
    alignItems: "center",
    gap: 6
  },
  dailyAmountStack: {
    alignItems: "center",
    minHeight: 26,
    gap: 1
  },
  dailyAmount: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 9,
    fontWeight: "700",
    color: theme.colors.textSubtle,
    letterSpacing: 0.2
  },
  dailyAmountExpense: {
    color: theme.colors.primary
  },
  dailyBarRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 3,
    height: CHART_BAR_HEIGHT,
    width: "100%"
  },
  dailyBarFill: {
    width: 10,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    minHeight: 0
  },
  dailyBarIncome: {
    backgroundColor: theme.colors.success
  },
  dailyBarExpense: {
    backgroundColor: theme.colors.primary
  },
  dailyLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 11,
    color: theme.colors.textMuted,
    fontWeight: "700",
    letterSpacing: 0.4
  },
  dailyLabelToday: {
    color: theme.colors.primary,
    fontWeight: "800"
  },
  weeklyEmpty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 13,
    marginTop: 8
  },
  positive: {
    color: theme.colors.success
  },
  negative: {
    color: theme.colors.danger
  }
});
