import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";

import { AnalyticsScreen } from "./src/screens/AnalyticsScreen";
import { BudgetScreen } from "./src/screens/BudgetScreen";
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { SummaryScreen } from "./src/screens/SummaryScreen";
import { TransactionsScreen } from "./src/screens/TransactionsScreen";
import { useResponsive } from "./src/hooks/useResponsive";

type TabKey = "dashboard" | "transactions" | "budgets" | "analytics" | "summary";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "dashboard", label: "Dashboard" },
  { key: "transactions", label: "Transactions" },
  { key: "budgets", label: "Budgets" },
  { key: "analytics", label: "Analytics" },
  { key: "summary", label: "Summary" }
];

export default function App() {
  const [tab, setTab] = useState<TabKey>("dashboard");
  const { isDesktop } = useResponsive();

  const content = useMemo(() => {
    switch (tab) {
      case "transactions":
        return <TransactionsScreen />;
      case "budgets":
        return <BudgetScreen />;
      case "analytics":
        return <AnalyticsScreen />;
      case "summary":
        return <SummaryScreen />;
      case "dashboard":
      default:
        return <DashboardScreen />;
    }
  }, [tab]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={[styles.appShell, isDesktop && styles.appShellDesktop]}>
        <View style={[styles.header, isDesktop && styles.headerDesktop]}>
          <View style={styles.brandBlock}>
            <Text style={styles.eyebrow}>Personal Finance Tracker</Text>
            <Text style={styles.title}>Money habits, budgets, and trends in one place</Text>
          </View>
          <View style={[styles.tabBar, isDesktop && styles.tabBarDesktop]}>
            {TABS.map((item) => (
              <Pressable
                key={item.key}
                onPress={() => setTab(item.key)}
                style={[styles.tabButton, tab === item.key && styles.tabButtonActive]}
              >
                <Text style={[styles.tabLabel, tab === item.key && styles.tabLabelActive]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.content}>{content}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f4f1ea"
  },
  appShell: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8
  },
  appShellDesktop: {
    paddingHorizontal: 28
  },
  header: {
    gap: 16,
    marginBottom: 12
  },
  headerDesktop: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between"
  },
  brandBlock: {
    maxWidth: 640,
    gap: 6
  },
  eyebrow: {
    fontSize: 13,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#6d6256",
    fontWeight: "700"
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    color: "#1c1712",
    fontWeight: "800"
  },
  tabBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  tabBarDesktop: {
    justifyContent: "flex-end",
    maxWidth: 640
  },
  tabButton: {
    backgroundColor: "#e7ded2",
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 14
  },
  tabButtonActive: {
    backgroundColor: "#1f7a5a"
  },
  tabLabel: {
    color: "#53483d",
    fontWeight: "700"
  },
  tabLabelActive: {
    color: "#fdfbf8"
  },
  content: {
    flex: 1
  }
});
