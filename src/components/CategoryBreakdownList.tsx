import { StyleSheet, Text, View } from "react-native";

import { CategorySpend } from "../types/finance";
import { useTheme } from "../providers/ThemeProvider";
import { formatCurrency } from "../utils/finance";

type Props = {
  data: CategorySpend[];
  emptyLabel?: string;
};

export function CategoryBreakdownList({
  data,
  emptyLabel = "No expenses recorded for this period yet."
}: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const PALETTE = [
    theme.colors.primary,
    theme.colors.success,
    theme.colors.warning,
    theme.colors.danger,
    theme.colors.info,
    theme.colors.primarySoft
  ];

  if (data.length === 0) {
    return <Text style={styles.empty}>{emptyLabel}</Text>;
  }

  const max = data.reduce((current, item) => Math.max(current, item.amount), 0);

  return (
    <View style={styles.list}>
      {data.map((item, index) => {
        const widthPct = max > 0 ? Math.max(8, Math.round((item.amount / max) * 100)) : 0;
        const color = PALETTE[index % PALETTE.length];
        return (
          <View key={item.category} style={styles.row}>
            <View style={styles.rowHeader}>
              <View style={styles.rowHeaderLeft}>
                <View style={[styles.dot, { backgroundColor: color }]} />
                <Text style={styles.category} numberOfLines={1}>
                  {item.category}
                </Text>
              </View>
              <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
            </View>

            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${widthPct}%`, backgroundColor: color }
                ]}
              />
            </View>

            <Text style={styles.share}>{(item.share * 100).toFixed(1)}% of total</Text>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  list: {
    gap: 14
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  },
  row: {
    gap: 6
  },
  rowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  rowHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999
  },
  category: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "700",
    flexShrink: 1
  },
  amount: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "800"
  },
  barTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.backgroundMuted,
    overflow: "hidden"
  },
  barFill: {
    height: "100%",
    borderRadius: 999
  },
  share: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 11,
    color: theme.colors.textSubtle
  }
});

