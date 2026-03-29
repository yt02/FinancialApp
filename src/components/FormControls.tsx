import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

type InputProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
};

export function LabeledInput({ label, value, onChangeText, placeholder }: InputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        style={styles.input}
        placeholderTextColor="#988d7f"
      />
    </View>
  );
}

type SegmentedProps = {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
};

export function SegmentedField({ label, options, value, onChange }: SegmentedProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.segmentWrap}>
        {options.map((option) => (
          <Pressable
            key={option}
            style={[styles.segment, option === value && styles.segmentActive]}
            onPress={() => onChange(option)}
          >
            <Text style={[styles.segmentLabel, option === value && styles.segmentLabelActive]}>
              {option}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 8
  },
  label: {
    color: "#594d41",
    fontWeight: "700"
  },
  input: {
    borderWidth: 1,
    borderColor: "#e0d3c2",
    backgroundColor: "#fcfaf6",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#1e1813"
  },
  segmentWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  segment: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#efe5d7"
  },
  segmentActive: {
    backgroundColor: "#1f7a5a"
  },
  segmentLabel: {
    color: "#64584c",
    fontWeight: "700"
  },
  segmentLabelActive: {
    color: "#fffdfa"
  }
});
