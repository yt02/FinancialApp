import { StyleSheet, Text, View } from "react-native";

import { PieChartView } from "../PieChartView";
import { SectionCard } from "../SectionCard";
import { useTheme } from "../../providers/ThemeProvider";
import { CategorySpend, InsightData } from "../../types/finance";
import { formatCurrency } from "../../utils/finance";

type Props = {
  categorySpend: CategorySpend[];
  insights: InsightData;
  isDesktop: boolean;
};

function InsightRow({
  label,
  value,
  tone
}: {
  label: string;
  value: string;
  tone?: "positive" | "negative";
}) {
  const { theme } = useTheme();
  const styles = createStyles(theme);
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

export function CategoryInsightsPanel({ categorySpend, insights, isDesktop }: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
      <SectionCard
        title="Category Analysis"
        subtitle="Live expense mix for the selected month"
        style={isDesktop ? styles.flexCard : undefined}
      >
        <PieChartView data={categorySpend} />
      </SectionCard>

      <SectionCard
        title="Insights"
        subtitle="Fast read on your financial health"
        style={isDesktop ? styles.flexCard : undefined}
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
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  layout: {
    gap: 20
  },
  layoutDesktop: {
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
    borderBottomColor: theme.colors.border,
    gap: 5
  },
  insightLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textSubtle,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1.1,
    fontWeight: "700"
  },
  insightValue: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "800"
  },
  positive: {
    color: theme.colors.success
  },
  negative: {
    color: theme.colors.danger
  }
});
