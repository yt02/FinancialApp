import { Pressable, StyleSheet, Text, View } from "react-native";

import { formatMonthLabel } from "../utils/date";

type Props = {
  months: string[];
  selectedMonth: string;
  onChange: (month: string) => void;
};

export function MonthPicker({ months, selectedMonth, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      {months.map((month) => (
        <Pressable
          key={month}
          onPress={() => onChange(month)}
          style={[styles.pill, month === selectedMonth && styles.pillActive]}
        >
          <Text style={[styles.label, month === selectedMonth && styles.labelActive]}>
            {formatMonthLabel(month)}
          </Text>
        </Pressable>
      ))}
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
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: "#efe5d7"
  },
  pillActive: {
    backgroundColor: "#d36c3d"
  },
  label: {
    color: "#614f41",
    fontWeight: "700"
  },
  labelActive: {
    color: "#fff9f5"
  }
});
