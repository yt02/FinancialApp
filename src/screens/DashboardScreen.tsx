import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";

import { KPICard } from "../components/KPICard";
import { MonthPicker } from "../components/MonthPicker";
import { PieChartView } from "../components/PieChartView";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { useResponsive } from "../hooks/useResponsive";
import { useFinanceStore } from "../store/useFinanceStore";
import { getMonthKey } from "../utils/date";
import {
  formatCurrency,
  getCategorySpend,
  getInsightData,
  getKpis,
  percentageLabel
} from "../utils/finance";
import { getGoogleAuthSetupSummary, getSavedGoogleAuthState } from "../services/googleAuth";

export function DashboardScreen() {
  const { isDesktop } = useResponsive();
  const {
    selectedMonth,
    setSelectedMonth,
    transactions,
    budgets,
    syncState,
    setSyncState
  } = useFinanceStore();
  const months = Array.from(new Set(transactions.map((item) => getMonthKey(item.date)))).sort();
  const availableMonths = months.length ? months : [selectedMonth];
  const kpis = getKpis(transactions, selectedMonth);
  const categorySpend = getCategorySpend(transactions, selectedMonth);
  const insights = getInsightData(transactions, budgets, selectedMonth);
  const googleAuthSetup = getGoogleAuthSetupSummary();

  useEffect(() => {
    let active = true;

    getSavedGoogleAuthState().then((authState) => {
      if (!active) {
        return;
      }

      setSyncState({ googleConnected: Boolean(authState?.accessToken) });
    });

    return () => {
      active = false;
    };
  }, [setSyncState]);

  return (
    <ScreenContainer>
      <MonthPicker
        months={availableMonths}
        selectedMonth={selectedMonth}
        onChange={setSelectedMonth}
      />

      <View style={styles.kpiGrid}>
        <KPICard label="Total Income" value={formatCurrency(kpis.totalIncome)} tone="positive" />
        <KPICard label="Total Expense" value={formatCurrency(kpis.totalExpense)} tone="negative" />
        <KPICard
          label="Savings"
          value={formatCurrency(kpis.savings)}
          tone={kpis.savings >= 0 ? "positive" : "negative"}
        />
        <KPICard
          label="Savings Rate"
          value={percentageLabel(kpis.savingsRate)}
          tone={kpis.savingsRate >= 0 ? "positive" : "negative"}
        />
      </View>

      <View style={[styles.analysisLayout, isDesktop && styles.analysisLayoutDesktop]}>
        <SectionCard
          title="Category Analysis"
          subtitle="Live expense mix for the selected month"
          style={styles.flexCard}
        >
          <PieChartView data={categorySpend} />
        </SectionCard>

        <SectionCard
          title="Insights"
          subtitle="Fast read on your financial health"
          style={styles.flexCard}
        >
          <View style={styles.insightList}>
            <InsightRow
              label="Top spending category"
              value={insights.topSpendingCategory ?? "No expense data"}
            />
            <InsightRow label="Overall status" value={insights.overallStatus} />
            <InsightRow
              label="Remaining budget"
              value={formatCurrency(insights.remainingBudget)}
              tone={insights.remainingBudget >= 0 ? "positive" : "negative"}
            />
            <InsightRow
              label="Over budget categories"
              value={
                insights.overBudgetCategories.length
                  ? insights.overBudgetCategories.join(", ")
                  : "None"
              }
              tone={insights.overBudgetCategories.length ? "negative" : "positive"}
            />
          </View>
        </SectionCard>
      </View>

      <SectionCard
        title="Google Sheets"
        subtitle="Phase 2 auth groundwork for future sheet sync"
      >
        <View style={styles.insightList}>
          <InsightRow
            label="Google connection"
            value={syncState.googleConnected ? "Connected" : "Not connected"}
            tone={syncState.googleConnected ? "positive" : "negative"}
          />
          <InsightRow
            label="OAuth client"
            value={
              googleAuthSetup.configured
                ? "Configured from EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID"
                : "Missing EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID"
            }
            tone={googleAuthSetup.configured ? "positive" : "negative"}
          />
          <InsightRow label="Redirect URI" value={googleAuthSetup.redirectUri} />
        </View>
        <Text style={styles.helperText}>
          Google OAuth setup is now wired for Expo AuthSession and SecureStore. To complete the
          sign-in flow later, use a development build or production build. Expo Go cannot finish
          the local OAuth redirect for this setup.
        </Text>
      </SectionCard>
    </ScreenContainer>
  );
}

function InsightRow({
  label,
  value,
  tone
}: {
  label: string;
  value: string;
  tone?: "positive" | "negative";
}) {
  return (
    <View style={styles.insightRow}>
      <Text style={styles.insightLabel}>{label}</Text>
      <Text
        style={[
          styles.insightValue,
          tone === "positive" && styles.positive,
          tone === "negative" && styles.negative
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  analysisLayout: {
    gap: 16
  },
  analysisLayoutDesktop: {
    flexDirection: "row"
  },
  flexCard: {
    flex: 1
  },
  insightList: {
    gap: 14
  },
  insightRow: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#efe5d7",
    gap: 4
  },
  insightLabel: {
    color: "#726658",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    fontWeight: "700"
  },
  insightValue: {
    color: "#1f1a15",
    fontSize: 17,
    fontWeight: "800"
  },
  helperText: {
    marginTop: 12,
    color: "#726658",
    fontSize: 13,
    lineHeight: 19
  },
  positive: {
    color: "#1f7a5a"
  },
  negative: {
    color: "#b33b2e"
  }
});
