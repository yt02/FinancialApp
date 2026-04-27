import { PropsWithChildren } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import { theme } from "../theme";

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
}>;

export function SectionCard({ children, title, subtitle, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.header}>
        <Text style={styles.kicker}>Executive Panel</Text>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.xl,
    padding: 22,
    gap: 18,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    ...theme.shadows.executive
  },
  header: {
    gap: 4
  },
  kicker: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    color: theme.colors.primary,
    textTransform: "uppercase",
    letterSpacing: 1.6,
    fontWeight: "700"
  },
  title: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.text
  },
  subtitle: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textMuted
  }
});
