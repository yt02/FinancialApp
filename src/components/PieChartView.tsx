import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { PieChart } from "react-native-gifted-charts";

import { CategorySpend } from "../types/finance";
import { useTheme } from "../providers/ThemeProvider";
import { formatCurrency } from "../utils/finance";

const PALETTE = ["#465E90", "#AEC6FF", "#7A91BC", "#D98A18", "#159A63", "#D84B5B"];

type Props = {
  data: CategorySpend[];
};

type PieItem = {
  value: number;
  color: string;
  itemData: CategorySpend;
};

type ActiveItem = {
  itemData: CategorySpend;
} | null;

export function PieChartView({ data }: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const [activeItem, setActiveItem] = useState<ActiveItem>(null);

  const total = data.reduce((sum, item) => sum + item.amount, 0);

  const currentCategory = activeItem?.itemData.category ?? "Total";
  const displayLabel =
    currentCategory.length > 12 ? `${currentCategory.slice(0, 12)}...` : currentCategory;
  const displayValue = formatCurrency(activeItem ? activeItem.itemData.amount : total).replace(
    "RM ",
    "RM"
  );

  // Must be memoised — gifted-charts calls this inside its own render cycle.
  // An inline arrow would create a new reference every render and trigger an
  // internal setState loop inside PieChart → "Maximum update depth exceeded".
  const CenterLabel = useCallback(
    () => (
      <View style={styles.centerLabel}>
        <Text style={styles.centerLabelTop}>{displayLabel.toUpperCase()}</Text>
        <Text style={styles.centerLabelBottom}>{displayValue}</Text>
      </View>
    ),
    [displayLabel, displayValue]
  );

  if (!data.length || total === 0) {
    return <Text style={styles.empty}>Add some expenses to see the category breakdown.</Text>;
  }

  const pieData: PieItem[] = data.slice(0, 6).map((item, index) => ({
    value: item.share * 100,
    color: PALETTE[index % PALETTE.length] ?? PALETTE[0],
    itemData: item
  }));

  return (
    <View style={styles.container}>
      <View style={styles.chartWrap}>
        <PieChart
          donut
          radius={84}
          innerRadius={60}
          data={pieData}
          innerCircleColor={theme.colors.surface}
          focusOnPress
          onPress={(item: PieItem) => setActiveItem(item)}
          centerLabelComponent={CenterLabel}
        />
      </View>

      <View style={styles.legendList}>
        {data.slice(0, 6).map((item, index) => (
          <View key={item.category} style={styles.legendItem}>
            <View
              style={[
                styles.swatch,
                { backgroundColor: PALETTE[index % PALETTE.length] ?? PALETTE[0] }
              ]}
            />
            <View style={styles.legendCopy}>
              <Text style={styles.legendCategory}>{item.category}</Text>
              <Text style={styles.legendValue}>
                {formatCurrency(item.amount)} - {(item.share * 100).toFixed(1)}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    gap: 18,
    alignItems: "center"
  },
  chartWrap: {
    alignItems: "center",
    justifyContent: "center",
    height: 190
  },
  centerLabel: {
    justifyContent: "center",
    alignItems: "center",
    gap: 2
  },
  centerLabelTop: {
    fontSize: 11,
    color: theme.colors.textSubtle,
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "700",
    letterSpacing: 1.1
  },
  centerLabelBottom: {
    fontSize: 14,
    color: theme.colors.text,
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "800"
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  },
  legendList: {
    width: "100%",
    gap: 10
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 999
  },
  legendCopy: {
    flex: 1
  },
  legendCategory: {
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "700",
    color: theme.colors.text
  },
  legendValue: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 13
  }
});
