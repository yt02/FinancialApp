import { Pressable, StyleSheet, Text, View } from "react-native";

import { theme } from "../theme";
import { formatMonthLabel } from "../utils/date";

type Props = {
  months: string[];
  selectedMonth: string;
  onChange: (month: string) => void;
};

export function MonthPicker({ months, selectedMonth, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      {months.map((month) => {
        const isActive = month === selectedMonth;
        return (
          <Pressable
            key={month}
            onPress={() => onChange(month)}
            style={[styles.pill, isActive && styles.pillActive]}
          >
            <Text style={[styles.label, isActive && styles.labelActive]}>{formatMonthLabel(month)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  pill: {
    borderRadius: theme.radii.pill,
    paddingVertical: 11,
    paddingHorizontal: 15,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.soft
  },
  pillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  label: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textMuted,
    fontWeight: "700"
  },
  labelActive: {
    color: theme.colors.surface
  }
});
