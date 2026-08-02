import { StyleSheet, Text, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";

import { useTheme } from "../providers/ThemeProvider";
import { useResponsive } from "../hooks/useResponsive";

type Point = {
  label: string;
  value: number;
};

type Props = {
  data: Point[];
  color: string;
  data2?: Point[];
  color2?: string;
  suffix?: string;
  variant?: "line" | "area";
  height?: number;
  widthOffset?: number;
};

export function LineChartView({
  data,
  color,
  data2,
  color2,
  suffix = "",
  variant = "line",
  height,
  widthOffset = 140
}: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { width } = useResponsive();

  if (data.length < 2) {
    return <Text style={styles.empty}>Two or more months are needed to show a trend line.</Text>;
  }

  const values = data.map((point) => point.value);
  const values2 = data2 ? data2.map((p) => p.value) : [];
  const max = Math.max(...values, ...values2);
  const min = Math.min(...values, ...values2, 0);
  const yAxisMax = Math.max(1, Math.ceil(max * 1.15));
  const yAxisMin = min < 0 ? Math.floor(min * 1.15) : 0;
  const noOfSectionsBelowXAxis = yAxisMin < 0 ? 2 : 0;

  const lineData = data.map((point) => ({
    value: point.value,
    labelComponent: () => (
      <View style={styles.labelWrap}>
        <Text style={styles.labelMonth}>{point.label}</Text>
      </View>
    ),
    hideDataPoint: false
  }));

  const lineData2 = data2 ? data2.map((point) => ({
    value: point.value,
    hideDataPoint: false
  })) : undefined;

  const safeChartWidth = Math.min(Math.max(width - widthOffset, 240), 860);
  const isArea = variant === "area";

  return (
    <View style={styles.wrap}>
      <LineChart
        data={lineData}
        data2={lineData2}
        color={color}
        color2={color2}
        thickness={3}
        thickness2={3}
        dataPointsColor={color}
        dataPointsColor2={color2}
        dataPointsRadius={4}
        curved
        areaChart={isArea}
        startFillColor={isArea ? color : undefined}
        endFillColor={isArea ? color : undefined}
        startOpacity={isArea ? 0.35 : 0}
        endOpacity={isArea ? 0.02 : 0}
        startFillColor2={isArea && color2 ? color2 : undefined}
        endFillColor2={isArea && color2 ? color2 : undefined}
        startOpacity2={isArea ? 0.35 : 0}
        endOpacity2={isArea ? 0.02 : 0}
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
        noOfSectionsBelowXAxis={noOfSectionsBelowXAxis}
        overflowBottom={35}
        initialSpacing={24}
        pointerConfig={{
          pointerStripUptoDataPoint: true,
          pointerStripColor: theme.colors.textSubtle,
          pointerStripWidth: 2,
          pointerColor: color,
          pointer2Color: color2,
          radius: 6,
          activatePointersOnLongPress: false,
          autoAdjustPointerLabelPosition: true,
          pointerLabelComponent: (items: Array<{ value: number }>) => {
            if (data2 && items.length > 1) {
              return (
                <View style={styles.tooltipBoxDual}>
                  <Text style={[styles.tooltipText, {color: color}]}>{`${items[0].value.toFixed(suffix === "%" ? 1 : 0)}${suffix}`}</Text>
                  <Text style={[styles.tooltipText, {color: color2}]}>{`${items[1].value.toFixed(suffix === "%" ? 1 : 0)}${suffix}`}</Text>
                </View>
              );
            }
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

const createStyles = (theme: any) => StyleSheet.create({
  wrap: {
    gap: 12,
    marginLeft: -6,
    paddingBottom: 15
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
  },
  tooltipBoxDual: {
    backgroundColor: theme.colors.text,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -2,
    marginLeft: -16,
    gap: 4
  }
});
