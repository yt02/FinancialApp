import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { CategorySpend } from "../types/finance";
import { formatCurrency } from "../utils/finance";

const COLORS = ["#1f7a5a", "#d36c3d", "#365c8d", "#e2a63b", "#8b5cf6", "#b33b2e"];

type Props = {
  data: CategorySpend[];
};

export function PieChartView({ data }: Props) {
  const total = data.reduce((sum, item) => sum + item.amount, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let startOffset = 0;

  if (!data.length || total === 0) {
    return <Text style={styles.empty}>Add some expenses to see the category breakdown.</Text>;
  }

  return (
    <View style={styles.container}>
      <Svg width={140} height={140} viewBox="0 0 140 140">
        <G rotation="-90" origin="70, 70">
          {data.slice(0, 6).map((item, index) => {
            const dash = circumference * item.share;
            const circle = (
              <Circle
                key={item.category}
                cx="70"
                cy="70"
                r={radius}
                fill="transparent"
                stroke={COLORS[index % COLORS.length]}
                strokeWidth="22"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-startOffset}
                strokeLinecap="butt"
              />
            );
            startOffset += dash;
            return circle;
          })}
        </G>
      </Svg>

      <View style={styles.legendList}>
        {data.slice(0, 5).map((item, index) => (
          <View key={item.category} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: COLORS[index % COLORS.length] }]} />
            <View style={styles.legendCopy}>
              <Text style={styles.legendCategory}>{item.category}</Text>
              <Text style={styles.legendValue}>
                {formatCurrency(item.amount)} - {(item.share * 100).toFixed(0)}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    alignItems: "center"
  },
  empty: {
    color: "#726658"
  },
  legendList: {
    width: "100%",
    gap: 10
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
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
    fontWeight: "700",
    color: "#1f1a15"
  },
  legendValue: {
    color: "#726658",
    fontSize: 13
  }
});
