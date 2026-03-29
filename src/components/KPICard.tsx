import { StyleSheet, Text, View } from "react-native";

type Props = {
  label: string;
  value: string;
  tone?: "positive" | "negative" | "neutral";
  helper?: string;
};

export function KPICard({ label, value, tone = "neutral", helper }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text
        style={[
          styles.value,
          tone === "positive" && styles.positive,
          tone === "negative" && styles.negative
        ]}
      >
        {value}
      </Text>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 150,
    backgroundColor: "#f7f2ea",
    borderRadius: 20,
    padding: 16,
    gap: 8
  },
  label: {
    fontSize: 13,
    color: "#736759",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    fontWeight: "700"
  },
  value: {
    fontSize: 28,
    lineHeight: 32,
    color: "#1b1712",
    fontWeight: "900"
  },
  helper: {
    fontSize: 13,
    color: "#6d6256"
  },
  positive: {
    color: "#1f7a5a"
  },
  negative: {
    color: "#b33b2e"
  }
});
