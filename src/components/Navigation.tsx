import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  LayoutDashboard,
  ArrowRightLeft,
  WalletCards,
  LineChart,
  PieChart
} from "lucide-react-native";

import { useTheme } from "../providers/ThemeProvider";

export type TabKey = "dashboard" | "transactions" | "budgets" | "analytics" | "summary";

export const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "dashboard", label: "Dashboard" },
  { key: "transactions", label: "Ledger" },
  { key: "budgets", label: "Budgets" },
  { key: "analytics", label: "Analytics" },
  { key: "summary", label: "Summary" }
];

function getIcon(key: TabKey, color: string, size: number) {
  switch (key) {
    case "dashboard":
      return <LayoutDashboard color={color} size={size} strokeWidth={2.2} />;
    case "transactions":
      return <ArrowRightLeft color={color} size={size} strokeWidth={2.2} />;
    case "budgets":
      return <WalletCards color={color} size={size} strokeWidth={2.2} />;
    case "analytics":
      return <LineChart color={color} size={size} strokeWidth={2.2} />;
    case "summary":
      return <PieChart color={color} size={size} strokeWidth={2.2} />;
    default:
      return null;
  }
}

type NavProps = {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
};

export function Sidebar({ activeTab, onTabChange }: NavProps) {
  const { theme } = useTheme();
  const sidebarStyles = createSidebarStyles(theme);

  return (
    <View style={sidebarStyles.container}>
      <View style={sidebarStyles.brandCard}>
        <LinearGradient
          colors={[theme.colors.primarySoft, theme.colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={sidebarStyles.logoBox}
        >
          <Text style={sidebarStyles.logoText}>FA</Text>
        </LinearGradient>
        <View style={sidebarStyles.brandCopy}>
          <Text style={sidebarStyles.brandLabel}>FinancialApp</Text>
          <Text style={sidebarStyles.brandSubtext}>Your Personal Finance Hub</Text>
        </View>
      </View>

      <View style={sidebarStyles.links}>
        {TABS.map((item) => {
          const isActive = activeTab === item.key;
          const color = isActive ? theme.colors.primary : theme.colors.textMuted;
          return (
            <Pressable
              key={item.key}
              onPress={() => onTabChange(item.key)}
              style={[sidebarStyles.link, isActive && sidebarStyles.linkActive]}
            >
              <View style={[sidebarStyles.iconWrap, isActive && sidebarStyles.iconWrapActive]}>
                {getIcon(item.key, color, 18)}
              </View>
              <Text style={[sidebarStyles.linkLabel, isActive && sidebarStyles.linkLabelActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function BottomBar({ activeTab, onTabChange }: NavProps) {
  const { theme } = useTheme();
  const bottomStyles = createBottomStyles(theme);

  return (
    <View style={bottomStyles.wrap} pointerEvents="box-none">
      <View style={bottomStyles.container}>
        {TABS.map((item) => {
          const isActive = activeTab === item.key;
          const color = isActive ? theme.colors.primary : theme.colors.textSubtle;
          return (
            <Pressable
              key={item.key}
              onPress={() => onTabChange(item.key)}
              style={[bottomStyles.link, isActive && bottomStyles.linkActive]}
            >
              {getIcon(item.key, color, 20)}
              <Text style={[bottomStyles.linkLabel, isActive && bottomStyles.linkLabelActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createSidebarStyles = (theme: any) => StyleSheet.create({
  container: {
    width: 280,
    borderRadius: theme.radii.xxl,
    backgroundColor: theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    paddingVertical: 24,
    paddingHorizontal: 18,
    gap: 22,
    ...theme.shadows.executive
  },
  brandCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center"
  },
  logoText: {
    color: theme.colors.surface,
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "800",
    fontSize: 16
  },
  brandCopy: {
    flex: 1,
    gap: 2
  },
  brandLabel: {
    color: theme.colors.text,
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 18,
    fontWeight: "800"
  },
  brandSubtext: {
    color: theme.colors.textMuted,
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 13
  },
  links: {
    gap: 8
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 20
  },
  linkActive: {
    backgroundColor: theme.colors.primarySoft
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center"
  },
  iconWrapActive: {
    backgroundColor: "transparent"
  },
  linkLabel: {
    flex: 1,
    color: theme.colors.textMuted,
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 15,
    fontWeight: "600"
  },
  linkLabelActive: {
    color: theme.colors.primary,
    fontWeight: "700"
  },
  portfolioCard: {
    backgroundColor: theme.colors.primaryTint,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    marginBottom: 24
  },
  portfolioHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  portfolioTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "700"
  },
  progressBar: {
    height: 6,
    backgroundColor: theme.colors.surface,
    borderRadius: 3,
    overflow: "hidden"
  },
  progressFill: {
    width: "75%",
    height: "100%",
    backgroundColor: theme.colors.primary,
    borderRadius: 3
  },
  upgradeBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center"
  },
  upgradeBtnText: {
    color: theme.colors.surface,
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 13
  },
  bottomLinks: {
    gap: 12,
    paddingHorizontal: 8
  },
  bottomLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8
  },
  bottomLinkLabel: {
    fontFamily: "IBMPlexSans_500Medium",
    color: theme.colors.textSubtle,
    fontSize: 14
  }
});

const createBottomStyles = (theme: any) => StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 14
  },
  container: {
    flexDirection: "row",
    backgroundColor: theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    borderRadius: 30,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 4,
    ...theme.shadows.executive
  },
  link: {
    flex: 1,
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    paddingVertical: 9,
    paddingHorizontal: 4
  },
  linkActive: {
    backgroundColor: theme.colors.primarySoft
  },
  linkLabel: {
    color: theme.colors.textSubtle,
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 11,
    fontWeight: "600"
  },
  linkLabelActive: {
    color: theme.colors.primary
  }
});
