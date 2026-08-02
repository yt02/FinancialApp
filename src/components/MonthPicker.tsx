import { useState } from "react";
import { Pressable, StyleSheet, Text, View, Platform, Modal, ScrollView, useWindowDimensions } from "react-native";
import { ChevronDown, Calendar, Check, X } from "lucide-react-native";

import { useTheme } from "../providers/ThemeProvider";
import { formatMonthLabel } from "../utils/date";

type Props = {
  months: string[];
  selectedMonth: string;
  onChange: (month: string) => void;
  variant?: 'light' | 'dark';
};

export function MonthPicker({ months, selectedMonth, onChange, variant = 'light' }: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const [isOpen, setIsOpen] = useState(false);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768; // Tablet and Desktop breakpoint

  const scrimStyle = [
    styles.scrim,
    isDesktop ? styles.scrimDesktop : styles.scrimMobile
  ];

  const contentStyle = [
    styles.modalContent,
    isDesktop ? styles.modalContentDesktop : styles.modalContentMobile
  ];

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => setIsOpen(true)}
        style={[styles.trigger, variant === 'dark' && styles.triggerDark]}
        accessibilityRole="button"
        accessibilityLabel="Select Month"
      >
        <Calendar size={16} color={variant === 'dark' ? "#94A3B8" : theme.colors.textMuted} strokeWidth={2} />
        <Text style={[styles.triggerText, variant === 'dark' && styles.triggerTextDark]}>{formatMonthLabel(selectedMonth)}</Text>
        <ChevronDown size={16} color={variant === 'dark' ? "#94A3B8" : theme.colors.textSubtle} strokeWidth={2.2} />
      </Pressable>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIsOpen(false)}
      >
        <Pressable style={scrimStyle} onPress={() => setIsOpen(false)}>
          <Pressable style={contentStyle} onPress={() => {}}>
            {/* Modal Header */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Select Month</Text>
              <Pressable
                onPress={() => setIsOpen(false)}
                style={styles.closeBtn}
                accessibilityLabel="Close select month modal"
              >
                <X color={theme.colors.textMuted} size={18} strokeWidth={2.2} />
              </Pressable>
            </View>

            {/* Scrollable Month List */}
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={true}
            >
              {months.map((month) => {
                const isActive = month === selectedMonth;
                return (
                  <Pressable
                    key={month}
                    onPress={() => {
                      onChange(month);
                      setIsOpen(false);
                    }}
                    style={[styles.item, isActive && styles.itemActive]}
                  >
                    <View style={styles.itemLeft}>
                      <Calendar
                        size={14}
                        color={isActive ? theme.colors.primary : theme.colors.textSubtle}
                        strokeWidth={2}
                      />
                      <Text style={[styles.itemLabel, isActive && styles.itemLabelActive]}>
                        {formatMonthLabel(month)}
                      </Text>
                    </View>
                    {isActive && (
                      <Check color={theme.colors.primary} size={16} strokeWidth={3} />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    // Component container wrapper
  },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: theme.radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.soft
  },
  triggerDark: {
    backgroundColor: "#1E293B",
    borderColor: "#1E293B",
  },
  triggerText: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textMuted,
    fontSize: 14,
    fontWeight: "700"
  },
  triggerTextDark: {
    color: "#F8FAFC",
  },
  scrim: {
    flex: 1,
    backgroundColor: "rgba(14, 20, 34, 0.45)"
  },
  scrimMobile: {
    justifyContent: "flex-end"
  },
  scrimDesktop: {
    justifyContent: "center",
    alignItems: "center"
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
    ...theme.shadows.executive
  },
  modalContentMobile: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "50%",
    width: "100%"
  },
  modalContentDesktop: {
    borderRadius: 24,
    width: 360,
    maxHeight: 400
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: theme.colors.border
  },
  headerTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "700"
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center"
  },
  scroll: {
    flexGrow: 0
  },
  scrollContent: {
    paddingVertical: 8
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 12
  },
  itemActive: {
    backgroundColor: theme.colors.primaryTint
  },
  itemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  itemLabel: {
    fontFamily: "IBMPlexSans_500Medium",
    fontSize: 15,
    color: theme.colors.textMuted
  },
  itemLabelActive: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontWeight: "700"
  }
});
