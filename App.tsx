import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View, Pressable, TextInput } from "react-native";
import { SafeAreaView, SafeAreaProvider } from "react-native-safe-area-context";
import {
  useFonts,
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  IBMPlexSans_700Bold
} from "@expo-google-fonts/ibm-plex-sans";
import { WifiOff } from "lucide-react-native";

import { AnalyticsScreen } from "./src/screens/AnalyticsScreen";
import { BudgetScreen } from "./src/screens/BudgetScreen";
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { ErrorBoundary } from "./src/components/ErrorBoundary";
import { useAutoSync } from "./src/hooks/useAutoSync";
import { useNetworkStatus } from "./src/hooks/useNetworkStatus";
import { SummaryScreen } from "./src/screens/SummaryScreen";
import { TransactionsScreen } from "./src/screens/TransactionsScreen";
import { useResponsive } from "./src/hooks/useResponsive";
import { Sidebar, BottomBar, TABS, TabKey } from "./src/components/Navigation";
import { ThemeProvider, useTheme } from "./src/providers/ThemeProvider";
import { Moon, Sun } from "lucide-react-native";

const TAB_COPY: Record<TabKey, { eyebrow: string; subtitle: string }> = {
  dashboard: {
    eyebrow: "Private Command Center",
    subtitle: "Cash flow, budget posture, and sync status in one place."
  },
  transactions: {
    eyebrow: "Transaction Management",
    subtitle: "Review recent activity and record new entries with less friction."
  },
  budgets: {
    eyebrow: "Spending Controls",
    subtitle: "Set category guardrails and watch remaining budget in real time."
  },
  analytics: {
    eyebrow: "Performance Insights",
    subtitle: "Track expense movement, savings direction, and long-term patterns."
  },
  summary: {
    eyebrow: "Monthly Snapshot",
    subtitle: "A concise rollup of income, expenses, and savings health by month."
  }
};

function AppContent() {
  const [fontsLoaded] = useFonts({
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold
  });
  const [tab, setTab] = useState<TabKey>("dashboard");
  const { isDesktop, isTablet } = useResponsive();
  const { isOnline } = useNetworkStatus();
  const isWideLayout = isDesktop || isTablet;
  const { theme, mode, toggleTheme } = useTheme();
  const styles = createStyles(theme);
  useAutoSync();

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

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#0B132B",
          alignItems: "center",
          justifyContent: "center",
          gap: 12
        }}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: "#1E293B",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <Text style={{ fontSize: 24 }}>💰</Text>
        </View>
        <Text
          style={{
            fontSize: 18,
            fontWeight: "700",
            color: "#F8FAFC",
            letterSpacing: 0.2
          }}
        >
          FinancialApp
        </Text>
        <Text style={{ fontSize: 13, color: "#94A3B8" }}>Loading…</Text>
      </View>
    );
  }

  const currentTabName = TABS.find((t) => t.key === tab)?.label ?? "Dashboard";
  const currentCopy = TAB_COPY[tab];
  const gradientColors = mode === "dark" 
    ? ["#050B14", "#0B132B", "#111827"] 
    : ["#EDF2FB", "#F7F9FF", "#E4EBF5"];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <View style={styles.canvas}>
        <LinearGradient
          colors={gradientColors as any}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.blob, styles.blobPrimary]} />
        <View style={[styles.blob, styles.blobMuted]} />

        <View style={[styles.appShell, isWideLayout && styles.appShellDesktop]}>
          {isWideLayout && <Sidebar activeTab={tab} onTabChange={setTab} />}

          <View style={styles.mainContent}>
            {(isWideLayout || !isOnline) && (
              <View
                style={[
                  styles.topBar,
                  isWideLayout ? styles.topBarDesktop : styles.topBarMobile,
                  !isWideLayout && { borderBottomWidth: 0, paddingVertical: 8 }
                ]}
              >
                {isWideLayout && (
                  <View style={styles.topBarLeft}>
                    <Text style={styles.breadcrumb}>/ {currentCopy.eyebrow}</Text>
                    <Text style={styles.title}>{currentTabName}</Text>
                    <Text style={styles.subtitle}>{currentCopy.subtitle}</Text>
                  </View>
                )}

                <View style={styles.topBarMeta}>
                  <Pressable onPress={toggleTheme} style={styles.themeToggleBtn}>
                    {mode === "dark" ? <Sun color={theme.colors.textSubtle} size={16} /> : <Moon color={theme.colors.textSubtle} size={16} />}
                  </Pressable>
                  {!isOnline && (
                    <View style={styles.offlinePill}>
                      <WifiOff color={theme.colors.danger} size={14} strokeWidth={2.5} />
                      <Text style={styles.offlineText}>Offline</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            <ErrorBoundary>
              <View style={styles.content}>{content}</View>
            </ErrorBoundary>
          </View>
        </View>

        {!isWideLayout && <BottomBar activeTab={tab} onTabChange={setTab} />}
      </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  canvas: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  blob: {
    position: "absolute",
    borderRadius: 999,
    opacity: 0.8
  },
  blobPrimary: {
    width: 260,
    height: 260,
    backgroundColor: "rgba(6, 182, 212, 0.15)",
    top: -80,
    right: -40
  },
  blobMuted: {
    width: 220,
    height: 220,
    backgroundColor: "rgba(168, 85, 247, 0.1)",
    bottom: 60,
    left: -80
  },
  appShell: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 16
  },
  appShellDesktop: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
    gap: 24
  },
  mainContent: {
    flex: 1,
    gap: 16
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)"
  },
  topBarDesktop: {
    paddingHorizontal: 32,
    paddingVertical: 20
  },
  topBarMobile: {
    paddingHorizontal: 16
  },
  topBarLeft: {
    flex: 1,
    gap: 4
  },
  breadcrumb: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.primary,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1.2
  },
  title: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 28,
    color: theme.colors.text,
    letterSpacing: -0.5,
    fontWeight: "800"
  },
  subtitle: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 14,
    color: theme.colors.textMuted,
    maxWidth: 400
  },
  topBarMeta: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 16
  },
  offlinePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: theme.colors.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radii.pill
  },
  offlineText: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 12,
    color: theme.colors.danger,
    fontWeight: "700"
  },
  topIcon: {
    padding: 8
  },
  notificationDot: {
    position: "absolute",
    top: 6,
    right: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.danger
  },
  profileChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingLeft: 16,
    borderLeftWidth: 1,
    borderColor: theme.colors.border
  },
  profileText: {
    alignItems: "flex-end"
  },
  profileName: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 14,
    color: theme.colors.text
  },
  profileRole: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 10,
    color: theme.colors.textSubtle,
    letterSpacing: 0.5
  },
  profileAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary
  },
  actionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    position: "relative"
  },
  actionDot: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    top: 10,
    right: 10
  },

  content: {
    flex: 1
  },
  themeToggleBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: theme.colors.surfaceMuted,
  }
});
