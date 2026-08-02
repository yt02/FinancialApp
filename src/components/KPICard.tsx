import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "../providers/ThemeProvider";
import { TrendingUp, TrendingDown, PiggyBank, Percent } from "lucide-react-native";

type Props = {
  label: string;
  value: string;
  tone?: "positive" | "negative" | "neutral" | "info";
  helper?: string;
  icon?: "income" | "expense" | "savings" | "rate";
};

export function KPICard({ label, value, tone = "neutral", helper, icon }: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  function renderIcon() {
    switch (icon) {
      case "income":
        return <TrendingUp color={theme.colors.success} size={18} />;
      case "expense":
        return <TrendingDown color={theme.colors.danger} size={18} />;
      case "savings":
        return <PiggyBank color={theme.colors.info} size={18} />;
      case "rate":
        return <Percent color={theme.colors.success} size={18} />;
      default:
        return null;
    }
  }

  return (
    <View
      style={[
        styles.card,
        tone === "positive" && styles.cardPositive,
        tone === "negative" && styles.cardNegative,
        tone === "info" && styles.cardInfo
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconBox, tone === "positive" && styles.iconBoxPositive, tone === "negative" && styles.iconBoxNegative, tone === "info" && styles.iconBoxInfo]}>
          {renderIcon()}
        </View>
        {helper ? (
          <View style={[styles.badge, tone === "positive" && styles.badgePositive, tone === "negative" && styles.badgeNegative, tone === "info" && styles.badgeInfo]}>
            <Text style={[styles.badgeText, tone === "positive" && styles.badgeTextPositive, tone === "negative" && styles.badgeTextNegative, tone === "info" && styles.badgeTextInfo]}>
              {helper}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.contentRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 170,
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "transparent",
    padding: 20,
    gap: 16,
    ...theme.shadows.soft
  },
  cardPositive: {
    borderBottomWidth: 4,
    borderBottomColor: theme.colors.successSoft
  },
  cardNegative: {
    borderBottomWidth: 4,
    borderBottomColor: theme.colors.dangerSoft
  },
  cardInfo: {
    borderBottomWidth: 4,
    borderBottomColor: theme.colors.infoSoft
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center"
  },
  iconBoxPositive: {
    backgroundColor: theme.colors.successSoft
  },
  iconBoxNegative: {
    backgroundColor: theme.colors.dangerSoft
  },
  iconBoxInfo: {
    backgroundColor: theme.colors.infoSoft
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceMuted
  },
  badgePositive: {
    backgroundColor: theme.colors.successSoft
  },
  badgeNegative: {
    backgroundColor: theme.colors.dangerSoft
  },
  badgeInfo: {
    backgroundColor: theme.colors.infoSoft
  },
  badgeText: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  badgeTextPositive: {
    color: theme.colors.success
  },
  badgeTextNegative: {
    color: theme.colors.danger
  },
  badgeTextInfo: {
    color: theme.colors.info
  },
  contentRow: {
    gap: 4
  },
  label: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 11,
    color: theme.colors.textSubtle,
    textTransform: "uppercase",
    letterSpacing: 1.2
  },
  value: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 24,
    color: theme.colors.text,
    fontWeight: "800"
  }
});
