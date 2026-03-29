import { StyleSheet, Text, View } from "react-native";
import Svg, { Path, Polyline } from "react-native-svg";

type Point = {
  label: string;
  value: number;
};

type Props = {
  data: Point[];
  color: string;
  suffix?: string;
};

export function LineChartView({ data, color, suffix = "" }: Props) {
  if (data.length < 2) {
    return <Text style={styles.empty}>Two or more months are needed to show a trend line.</Text>;
  }

  const values = data.map((point) => point.value);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const width = 280;
  const height = 140;

  const points = data
    .map((point, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((point.value - min) / range) * (height - 16) - 8;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <View style={styles.wrap}>
      <Svg width="100%" height="160" viewBox={`0 0 ${width} ${height + 20}`}>
        <Path d={`M0 ${height} H${width}`} stroke="#d5c8b6" strokeWidth="1" />
        <Polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>

      <View style={styles.labels}>
        {data.map((point) => (
          <View key={point.label} style={styles.labelItem}>
            <Text style={styles.labelMonth}>{point.label}</Text>
            <Text style={styles.labelValue}>
              {point.value.toFixed(suffix === "%" ? 1 : 0)}
              {suffix}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12
  },
  empty: {
    color: "#726658"
  },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8
  },
  labelItem: {
    alignItems: "center",
    flex: 1
  },
  labelMonth: {
    color: "#726658",
    fontSize: 12,
    fontWeight: "700"
  },
  labelValue: {
    color: "#1f1a15",
    fontSize: 12
  }
});
