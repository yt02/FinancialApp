import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
  useWindowDimensions,
  Alert
} from "react-native";
import { X, Plus, Trash2, Calendar, TrendingUp, TrendingDown, Check, Edit2, History } from "lucide-react-native";

import { useTheme } from "../providers/ThemeProvider";
import { useFinanceStore } from "../store/useFinanceStore";
import { formatCurrency } from "../utils/finance";
import { getCurrentDateISO, formatMonthLabel } from "../utils/date";
import { DateField, LabeledInput } from "./FormControls";

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function InvestmentsModal({ visible, onClose }: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { investments, addInvestment, updateInvestment, deleteInvestment } = useFinanceStore();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [historyExpanded, setHistoryExpanded] = useState<Record<string, boolean>>({});

  // Add Investment Form Fields
  const [name, setName] = useState("");
  const [date, setDate] = useState(getCurrentDateISO());
  const [initialValue, setInitialValue] = useState("");
  const [description, setDescription] = useState("");

  // Edit Current Value Field
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [tempCurrentValue, setTempCurrentValue] = useState("");

  // Sort investments by updatedAt descending (as requested by user)
  const sortedInvestments = [...investments].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  // Portfolio Totals
  const totalPrincipal = investments.reduce((sum, inv) => sum + inv.initialValue, 0);
  const totalCurrentValue = investments.reduce((sum, inv) => sum + inv.currentValue, 0);
  const netReturn = totalCurrentValue - totalPrincipal;
  const returnPercentage = totalPrincipal > 0 ? (netReturn / totalPrincipal) * 100 : 0;

  function handleAdd() {
    const trimmedName = name.trim();
    const principalNum = Number(initialValue);

    if (!trimmedName) {
      alertMsg("Required", "Please enter a valid investment name.");
      return;
    }
    if (Number.isNaN(principalNum) || principalNum <= 0) {
      alertMsg("Invalid Amount", "Please enter a positive purchase amount.");
      return;
    }

    addInvestment({
      name: trimmedName,
      date,
      initialValue: principalNum,
      currentValue: principalNum, // initially equal to purchase price
      description: description.trim() || undefined
    });

    // Reset Form
    setName("");
    setDate(getCurrentDateISO());
    setInitialValue("");
    setDescription("");
    setShowAddForm(false);
  }

  function handleUpdateCurrentValue(id: string) {
    const valueNum = Number(tempCurrentValue);
    if (Number.isNaN(valueNum) || valueNum < 0) {
      alertMsg("Invalid Valuation", "Please enter a non-negative current valuation.");
      return;
    }

    updateInvestment(id, { currentValue: valueNum });
    setUpdatingId(null);
    setTempCurrentValue("");
  }

  function handleDelete(id: string, name: string) {
    if (Platform.OS === "web") {
      if (window.confirm(`Are you sure you want to delete your investment in "${name}"?`)) {
        deleteInvestment(id);
      }
    } else {
      Alert.alert(
        "Delete Investment",
        `Are you sure you want to delete your investment in "${name}"?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: () => deleteInvestment(id) }
        ]
      );
    }
  }

  function alertMsg(title: string, message: string) {
    if (Platform.OS === "web") {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  }

  const scrimStyle = [styles.scrim, isDesktop ? styles.scrimDesktop : styles.scrimMobile];
  const contentStyle = [styles.sheet, isDesktop ? styles.sheetDesktop : styles.sheetMobile];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={scrimStyle} onPress={onClose}>
        <Pressable style={contentStyle} onPress={() => {}}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Investments Portfolio</Text>
            <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close investments modal">
              <X color={theme.colors.textMuted} size={18} strokeWidth={2.2} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
          >
            {/* Portfolio Dashboard */}
            <View style={styles.dashboardCard}>
              <View style={styles.dashboardMetric}>
                <Text style={styles.dashboardLabel}>PORTFOLIO VALUE</Text>
                <Text style={styles.dashboardValue}>{formatCurrency(totalCurrentValue)}</Text>
              </View>

              <View style={styles.dashboardRow}>
                <View style={styles.dashboardCell}>
                  <Text style={styles.dashboardSubLabel}>Total Invested</Text>
                  <Text style={styles.dashboardSubValue}>{formatCurrency(totalPrincipal)}</Text>
                </View>
                <View style={styles.dashboardDivider} />
                <View style={styles.dashboardCell}>
                  <Text style={styles.dashboardSubLabel}>Total Return</Text>
                  <View style={styles.returnBadgeRow}>
                    {netReturn >= 0 ? (
                      <TrendingUp size={14} color={theme.colors.success} strokeWidth={2.5} />
                    ) : (
                      <TrendingDown size={14} color={theme.colors.danger} strokeWidth={2.5} />
                    )}
                    <Text
                      style={[
                        styles.dashboardReturnText,
                        { color: netReturn >= 0 ? theme.colors.success : theme.colors.danger }
                      ]}
                    >
                      {netReturn >= 0 ? "+" : ""}{returnPercentage.toFixed(1)}%
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Toggle Add Investment Form */}
            {!showAddForm ? (
              <Pressable style={styles.addBtn} onPress={() => setShowAddForm(true)}>
                <Plus size={16} color={theme.colors.surface} strokeWidth={2.5} />
                <Text style={styles.addBtnLabel}>Record New Investment</Text>
              </Pressable>
            ) : (
              <View style={styles.formContainer}>
                <View style={styles.formHeader}>
                  <Text style={styles.formTitle}>Record Investment</Text>
                  <Pressable onPress={() => setShowAddForm(false)}>
                    <Text style={styles.formCancelLink}>Cancel</Text>
                  </Pressable>
                </View>

                <LabeledInput
                  label="Investment Name"
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. S&P 500 ETF, Bitcoin, Tech Fund"
                  autoCapitalize="words"
                />

                <DateField label="Purchase Date" value={date} onChange={setDate} />

                <LabeledInput
                  label="Invested Principal Amount (RM)"
                  value={initialValue}
                  onChangeText={(val) => setInitialValue(val.replace(/[^0-9.]/g, ""))}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  inputMode="decimal"
                />

                <LabeledInput
                  label="Memo / Description (Optional)"
                  value={description}
                  onChangeText={setDescription}
                  placeholder="e.g. Brokerage account purchase"
                />

                <Pressable style={styles.submitBtn} onPress={handleAdd}>
                  <Text style={styles.submitBtnText}>Save Investment</Text>
                </Pressable>
              </View>
            )}

            {/* Investments List Section */}
            <View style={styles.listSection}>
              <Text style={styles.sectionTitle}>Assets List ({investments.length})</Text>

              {sortedInvestments.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No investments recorded yet.</Text>
                </View>
              ) : (
                sortedInvestments.map((inv) => {
                  const invReturn = inv.currentValue - inv.initialValue;
                  const invReturnPct = inv.initialValue > 0 ? (invReturn / inv.initialValue) * 100 : 0;
                  const isUpdating = updatingId === inv.id;

                  return (
                    <View key={inv.id} style={styles.assetCard}>
                      <View style={styles.assetCardHeader}>
                        <View style={styles.assetCardTitleWrap}>
                          <Text style={styles.assetName}>{inv.name}</Text>
                          {inv.description ? (
                            <Text style={styles.assetDesc} numberOfLines={1}>
                              {inv.description}
                            </Text>
                          ) : null}
                        </View>
                        <Pressable
                          style={styles.deleteAssetBtn}
                          onPress={() => handleDelete(inv.id, inv.name)}
                          accessibilityLabel="Delete asset"
                        >
                          <Trash2 color={theme.colors.textSubtle} size={15} />
                        </Pressable>
                      </View>

                      <View style={styles.assetMetaRow}>
                        <View style={styles.metaCol}>
                          <Text style={styles.metaLabel}>Purchase Principal</Text>
                          <Text style={styles.metaValue}>{formatCurrency(inv.initialValue)}</Text>
                          <Text style={styles.metaDate}>{inv.date}</Text>
                        </View>
                        <View style={styles.metaColRight}>
                          <Text style={styles.metaLabel}>Current Valuation</Text>
                          {isUpdating ? (
                            <View style={styles.inlineUpdateRow}>
                              <TextInput
                                style={styles.inlineInput}
                                value={tempCurrentValue}
                                onChangeText={(val) => setTempCurrentValue(val.replace(/[^0-9.]/g, ""))}
                                placeholder="0.00"
                                keyboardType="decimal-pad"
                                inputMode="decimal"
                                autoFocus
                              />
                              <Pressable
                                style={styles.inlineSaveBtn}
                                onPress={() => handleUpdateCurrentValue(inv.id)}
                              >
                                <Check size={14} color={theme.colors.surface} strokeWidth={2.5} />
                              </Pressable>
                              <Pressable style={styles.inlineCancelBtn} onPress={() => setUpdatingId(null)}>
                                <X size={14} color={theme.colors.textMuted} />
                              </Pressable>
                            </View>
                          ) : (
                            <View style={styles.inlineValuationDisplay}>
                              <Text style={styles.metaValue}>{formatCurrency(inv.currentValue)}</Text>
                              <Pressable
                                style={styles.inlineEditBtn}
                                onPress={() => {
                                  setUpdatingId(inv.id);
                                  setTempCurrentValue(String(inv.currentValue));
                                }}
                                accessibilityLabel="Edit current valuation"
                              >
                                <Edit2 size={12} color={theme.colors.primary} />
                              </Pressable>
                            </View>
                          )}
                          <Text
                            style={[
                              styles.assetReturnText,
                              { color: invReturn >= 0 ? theme.colors.success : theme.colors.danger }
                            ]}
                          >
                            {invReturn >= 0 ? "+" : ""}{invReturnPct.toFixed(1)}%
                          </Text>
                        </View>
                      </View>

                      {/* History Toggle */}
                      {inv.history && inv.history.length > 0 && (
                        <View style={styles.historySection}>
                          <Pressable 
                            style={styles.historyToggle}
                            onPress={() => setHistoryExpanded(prev => ({ ...prev, [inv.id]: !prev[inv.id] }))}
                          >
                            <History size={12} color={theme.colors.textSubtle} />
                            <Text style={styles.historyToggleText}>
                              {historyExpanded[inv.id] ? "Hide History" : "View History"}
                            </Text>
                          </Pressable>
                          
                          {historyExpanded[inv.id] && (
                            <View style={styles.historyList}>
                              {inv.history.map((h, idx) => (
                                <View key={`${h.date}-${idx}`} style={styles.historyRow}>
                                  <Text style={styles.historyDate}>{h.date}</Text>
                                  <Text style={styles.historyValue}>{formatCurrency(h.value)}</Text>
                                </View>
                              ))}
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(14, 20, 34, 0.48)"
  },
  scrimMobile: {
    justifyContent: "center",
    alignItems: "center"
  },
  scrimDesktop: {
    justifyContent: "center",
    alignItems: "center"
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
    ...theme.shadows.executive
  },
  sheetMobile: {
    borderRadius: 24,
    maxHeight: "85%",
    width: "90%"
  },
  sheetDesktop: {
    borderRadius: 24,
    width: 520,
    maxHeight: "80%"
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
    fontSize: 18,
    color: theme.colors.text,
    fontWeight: "800"
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center"
  },
  scroll: {
    flexShrink: 1
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 20
  },
  // Dashboard card
  dashboardCard: {
    backgroundColor: theme.colors.primaryTint,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(174, 198, 255, 0.4)",
    padding: 18,
    gap: 16
  },
  dashboardMetric: {
    alignItems: "center",
    gap: 4
  },
  dashboardLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    color: theme.colors.primary,
    letterSpacing: 1.5,
    fontWeight: "700"
  },
  dashboardValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 28,
    color: theme.colors.text,
    fontWeight: "800"
  },
  dashboardRow: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(174, 198, 255, 0.35)",
    paddingTop: 14
  },
  dashboardCell: {
    flex: 1,
    alignItems: "center",
    gap: 3
  },
  dashboardDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(174, 198, 255, 0.35)"
  },
  dashboardSubLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 11,
    color: theme.colors.textSubtle
  },
  dashboardSubValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: "700"
  },
  returnBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  dashboardReturnText: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    fontWeight: "700"
  },
  // Add button
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    borderRadius: 18,
    paddingVertical: 14,
    gap: 8,
    ...theme.shadows.soft
  },
  addBtnLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 14,
    color: theme.colors.surface,
    fontWeight: "700"
  },
  // Form container
  formContainer: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    gap: 14
  },
  formHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4
  },
  formTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: "700"
  },
  formCancelLink: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 13,
    color: theme.colors.textSubtle
  },
  submitBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 6
  },
  submitBtnText: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontSize: 13,
    fontWeight: "700"
  },
  // Assets list
  listSection: {
    gap: 12
  },
  sectionTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: "700",
    marginBottom: 2
  },
  emptyContainer: {
    paddingVertical: 32,
    alignItems: "center"
  },
  emptyText: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textSubtle
  },
  assetCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 14,
    gap: 12,
    ...theme.shadows.soft
  },
  assetCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12
  },
  assetCardTitleWrap: {
    flex: 1,
    gap: 2
  },
  assetName: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: "800"
  },
  assetDesc: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 12,
    color: theme.colors.textSubtle
  },
  deleteAssetBtn: {
    padding: 4,
    borderRadius: 6,
    backgroundColor: theme.colors.surfaceMuted
  },
  assetMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end"
  },
  metaCol: {
    gap: 2
  },
  metaColRight: {
    alignItems: "flex-end",
    gap: 2
  },
  metaLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 10,
    color: theme.colors.textSubtle,
    textTransform: "uppercase",
    letterSpacing: 0.8
  },
  metaValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: "700"
  },
  metaDate: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 11,
    color: theme.colors.textSubtle
  },
  assetReturnText: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 12,
    fontWeight: "700"
  },
  // Inline edit
  inlineValuationDisplay: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  inlineEditBtn: {
    padding: 4,
    borderRadius: 4,
    backgroundColor: theme.colors.primaryTint
  },
  inlineUpdateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2
  },
  inlineInput: {
    width: 76,
    height: 28,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 6,
    paddingHorizontal: 6,
    fontSize: 13,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface
  },
  inlineSaveBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: theme.colors.success,
    alignItems: "center",
    justifyContent: "center"
  },
  inlineCancelBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: theme.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center"
  },
  historySection: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSoft
  },
  historyToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 4
  },
  historyToggleText: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 11,
    color: theme.colors.textSubtle,
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  historyList: {
    marginTop: 12,
    gap: 8,
    backgroundColor: theme.colors.surfaceMuted,
    padding: 12,
    borderRadius: 12
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  historyDate: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 12,
    color: theme.colors.textSubtle
  },
  historyValue: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 13,
    color: theme.colors.text
  }
});
