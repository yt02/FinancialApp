import { Platform, type ViewStyle } from "react-native";

const lightExecutiveShadow =
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#6E7D99",
      shadowOpacity: 0.12,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 12 }
    },
    android: {
      elevation: 8
    },
    default: {
      shadowColor: "#6E7D99",
      shadowOpacity: 0.12,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 12 }
    }
  }) ?? {};

const lightSoftShadow =
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#8C98AB",
      shadowOpacity: 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 }
    },
    android: {
      elevation: 4
    },
    default: {
      shadowColor: "#8C98AB",
      shadowOpacity: 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 }
    }
  }) ?? {};

const darkExecutiveShadow =
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#000000",
      shadowOpacity: 0.4,
      shadowRadius: 32,
      shadowOffset: { width: 0, height: 16 }
    },
    android: {
      elevation: 12
    },
    default: {
      shadowColor: "#000000",
      shadowOpacity: 0.4,
      shadowRadius: 32,
      shadowOffset: { width: 0, height: 16 }
    }
  }) ?? {};

const darkSoftShadow =
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#000000",
      shadowOpacity: 0.25,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 }
    },
    android: {
      elevation: 6
    },
    default: {
      shadowColor: "#000000",
      shadowOpacity: 0.25,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 }
    }
  }) ?? {};

const radii = {
  pill: 999,
  lg: 20,
  xl: 28,
  xxl: 36
} as const;

export const lightTheme = {
  colors: {
    background: "#F7F9FF",
    backgroundStrong: "#EDF2FB",
    backgroundMuted: "#E4EBF5",
    surface: "#FFFFFF",
    surfaceSoft: "rgba(255,255,255,0.72)",
    surfaceMuted: "#F3F6FC",
    surfaceRaised: "#E9EEF7",
    primary: "#06B6D4",
    primarySoft: "rgba(6, 182, 212, 0.2)",
    primaryTint: "#E0F7FA",
    text: "#161C23",
    textMuted: "#44474F",
    textSubtle: "#747780",
    border: "#D7DDE8",
    borderSoft: "rgba(0,0,0,0.06)",
    success: "#159A63",
    successSoft: "#E7F7EF",
    danger: "#D84B5B",
    dangerSoft: "#FCECEF",
    warning: "#D98A18",
    warningSoft: "#FFF3DF",
    info: "#4D86D8",
    infoSoft: "#EEF5FF",
    categoryIncomeBg: "#E8FAF2",
    categoryFreelanceBg: "#EEF5FF",
    categoryTravelBg: "#FFF4E8",
    categoryHealthBg: "#FFECEF",
    categoryShoppingBg: "#F5EEFF",
    categoryEducationBg: "#EBF9FF",
    categoryOtherBg: "#F0F2F7"
  },
  radii,
  shadows: {
    executive: lightExecutiveShadow,
    soft: lightSoftShadow
  }
} as const;

export const darkTheme = {
  colors: {
    background: "#0B132B",
    backgroundStrong: "#050B14",
    backgroundMuted: "#111827",
    surface: "#1E293B",
    surfaceSoft: "rgba(30, 41, 59, 0.72)",
    surfaceMuted: "#334155",
    surfaceRaised: "#475569",
    primary: "#06B6D4",
    primarySoft: "rgba(6, 182, 212, 0.2)",
    primaryTint: "#164E63",
    text: "#F8FAFC",
    textMuted: "#94A3B8",
    textSubtle: "#64748B",
    border: "#334155",
    borderSoft: "rgba(255, 255, 255, 0.08)",
    success: "#10B981",
    successSoft: "rgba(16, 185, 129, 0.15)",
    danger: "#EF4444",
    dangerSoft: "rgba(239, 68, 68, 0.15)",
    warning: "#F59E0B",
    warningSoft: "rgba(245, 158, 11, 0.15)",
    info: "#3B82F6",
    infoSoft: "rgba(59, 130, 246, 0.15)",
    categoryIncomeBg: "rgba(16, 185, 129, 0.15)",
    categoryFreelanceBg: "rgba(59, 130, 246, 0.15)",
    categoryTravelBg: "rgba(245, 158, 11, 0.15)",
    categoryHealthBg: "rgba(239, 68, 68, 0.15)",
    categoryShoppingBg: "rgba(168, 85, 247, 0.15)",
    categoryEducationBg: "rgba(6, 182, 212, 0.15)",
    categoryOtherBg: "rgba(148, 163, 184, 0.15)"
  },
  radii,
  shadows: {
    executive: darkExecutiveShadow,
    soft: darkSoftShadow
  }
} as const;

export type Theme = typeof darkTheme;

