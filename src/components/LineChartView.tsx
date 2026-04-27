import { StyleSheet, Text, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";

import { theme } from "../theme";
import { useResponsive } from "../hooks/useResponsive";

type Point = {
  label: string;
  value: number;
};

type Props = {
  data: Point[];
  color: string;
  suffix?: string;
  variant?: "line" | "area";
  height?: number;
  widthOffset?: number;
};

export function LineChartView({
  data,
  color,
  suffix = "",
  variant = "line",
  height,
  widthOffset = 140
}: Props) {
  const { width } = useResponsive();

  if (data.length < 2) {
    return <Text style={styles.empty}>Two or more months are needed to show a trend line.</Text>;
  }

  const values = data.map((point) => point.value);
  const max = Math.max(...values);
  const min = Math.min(...values, 0);
  const yAxisMax = Math.max(1, Math.ceil(max * 1.15));
  const yAxisMin = min < 0 ? Math.floor(min * 1.15) : 0;

  const lineData = data.map((point) => ({
    value: point.value,
    labelComponent: () => (
      <View style={styles.labelWrap}>
        <Text style={styles.labelMonth}>{point.label}</Text>
      </View>
    ),
    hideDataPoint: false
  }));

  const safeChartWidth = Math.min(Math.max(width - widthOffset, 240), 860);
  const isArea = variant === "area";

  return (
    <View style={styles.wrap}>
      <LineChart
        data={lineData}
        color={color}
        thickness={3}
        dataPointsColor={color}
        dataPointsRadius={4}
        curved
        areaChart={isArea}
        startFillColor={isArea ? color : undefined}
        endFillColor={isArea ? color : undefined}
        startOpacity={isArea ? 0.35 : 0}
        endOpacity={isArea ? 0.02 : 0}
        yAxisColor={theme.colors.border}
        xAxisColor={theme.colors.border}
        yAxisTextStyle={{
          color: theme.colors.textSubtle,
          fontFamily: "IBMPlexSans_400Regular",
          fontSize: 10
        }}
        rulesColor={theme.colors.backgroundMuted}
        hideRules={false}
        width={safeChartWidth}
        height={height}
        yAxisLabelSuffix={suffix}
        maxValue={yAxisMax}
        mostNegativeValue={yAxisMin}
        initialSpacing={24}
        pointerConfig={{
          pointerStripUptoDataPoint: true,
          pointerStripColor: color,
          pointerStripWidth: 2,
          pointerColor: color,
          radius: 6,
          activatePointersOnLongPress: false,
          autoAdjustPointerLabelPosition: true,
          pointerLabelComponent: (items: Array<{ value: number }>) => {
            const valString = `${items[0].value.toFixed(suffix === "%" ? 1 : 0)}${suffix}`;
            return (
              <View style={styles.tooltipBox}>
                <Text style={styles.tooltipText}>{valString}</Text>
              </View>
            );
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
    marginLeft: -6
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  },
  labelWrap: {
    width: 40,
    marginLeft: 16
  },
  labelMonth: {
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
    justifyContent: "center",
    alignItems: "center",
    marginTop: -2,
    marginLeft: -16
  },
  tooltipText: {
    color: theme.colors.surface,
    fontSize: 12,
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "800"
  }
});
