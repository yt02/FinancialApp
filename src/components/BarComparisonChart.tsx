import { StyleSheet, Text, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";

import { useTheme } from "../providers/ThemeProvider";
import { useResponsive } from "../hooks/useResponsive";
import { formatCurrency } from "../utils/finance";

type Bar = {
  label: string;
  income: number;
  expense: number;
};

type Props = {
  data: Bar[];
  widthOffset?: number;
};

export function BarComparisonChart({ data, widthOffset = 140 }: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { width } = useResponsive();

  if (data.length === 0) {
    return <Text style={styles.empty}>Add transactions to compare income against expenses.</Text>;
  }

  const max = data.reduce(
    (current, item) => Math.max(current, item.income, item.expense),
    0
  );
  const yAxisMax = Math.max(1, Math.ceil((max * 1.15) / 100) * 100);

  const barData = data.flatMap((item, index) => {
    const showLabel = (
      <View style={styles.labelWrap}>
        <Text style={styles.labelText}>{item.label}</Text>
      </View>
    );

    return [
      {
        value: item.income,
        spacing: 2,
        frontColor: theme.colors.success,
        gradientColor: theme.colors.successSoft,
        labelComponent: () => showLabel
      },
      {
        value: item.expense,
        spacing: index === data.length - 1 ? 0 : 22,
        frontColor: theme.colors.danger,
        gradientColor: theme.colors.dangerSoft
      }
    ];
  });

  const safeChartWidth = Math.min(Math.max(width - widthOffset, 240), 860);

  return (
    <View style={styles.wrap}>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: theme.colors.success }]} />
          <Text style={styles.legendLabel}>Income</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: theme.colors.danger }]} />
          <Text style={styles.legendLabel}>Expense</Text>
        </View>
      </View>

      <BarChart
        data={barData}
        barWidth={14}
        barBorderRadius={4}
        showGradient
        spacing={22}
        initialSpacing={18}
        width={safeChartWidth}
        height={200}
        maxValue={yAxisMax}
        noOfSections={4}
        yAxisColor={theme.colors.border}
        xAxisColor={theme.colors.border}
        rulesColor={theme.colors.backgroundMuted}
        yAxisTextStyle={{
          color: theme.colors.textSubtle,
          fontFamily: "IBMPlexSans_400Regular",
          fontSize: 10
        }}
        renderTooltip={(item: { value: number }) => (
          <View style={styles.tooltipBox}>
            <Text style={styles.tooltipText}>{formatCurrency(item.value)}</Text>
          </View>
        )}
      />
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  wrap: {
    gap: 14,
    marginLeft: -6
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  },
  legendRow: {
    flexDirection: "row",
    gap: 16,
    paddingHorizontal: 6
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 4
  },
  legendLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textMuted,
    fontSize: 12
  },
  labelWrap: {
    width: 50,
    marginLeft: -10,
    marginTop: 4
  },
  labelText: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textSubtle,
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center"
  },
  tooltipBox: {
    backgroundColor: theme.colors.text,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 6
  },
  tooltipText: {
    color: theme.colors.surface,
    fontSize: 12,
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "800"
  }
});

