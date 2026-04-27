import { Platform, type ViewStyle } from "react-native";

const executiveShadow =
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

const softShadow =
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

export const theme = {
  colors: {
    background: "#F7F9FF",
    backgroundStrong: "#EDF2FB",
    backgroundMuted: "#E4EBF5",
    surface: "#FFFFFF",
    surfaceSoft: "rgba(255,255,255,0.72)",
    surfaceMuted: "#F3F6FC",
    surfaceRaised: "#E9EEF7",
    primary: "#465E90",
    primarySoft: "#AEC6FF",
    primaryTint: "#EFF4FF",
    text: "#161C23",
    textMuted: "#44474F",
    textSubtle: "#747780",
    border: "#D7DDE8",
    borderSoft: "rgba(255,255,255,0.6)",
    success: "#159A63",
    successSoft: "#E7F7EF",
    danger: "#D84B5B",
    dangerSoft: "#FCECEF",
    warning: "#D98A18",
    warningSoft: "#FFF3DF",
    info: "#4D86D8",
    infoSoft: "#EEF5FF",
    // ─── Semantic category background tokens ─────────────────────────────────
    // Used for transaction category icon backgrounds in TransactionsScreen.
    // Keeping these in the theme ensures visual consistency if the palette changes.
    categoryIncomeBg: "#E8FAF2",
    categoryFreelanceBg: "#EEF5FF",
    categoryTravelBg: "#FFF4E8",
    categoryHealthBg: "#FFECEF",
    categoryShoppingBg: "#F5EEFF",
    categoryEducationBg: "#EBF9FF",
    categoryOtherBg: "#F0F2F7"
  },
  radii: {
    pill: 999,
    lg: 20,
    xl: 28,
    xxl: 36
  },
  shadows: {
    executive: executiveShadow,
    soft: softShadow
  }
} as const;
