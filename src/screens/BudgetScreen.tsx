import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View, Modal, ScrollView } from "react-native";
import { Edit2, X } from "lucide-react-native";
import { PieChart } from "react-native-gifted-charts";

import { EXPENSE_CATEGORIES } from "../constants/categories";
import { CategorySelectorField, LabeledInput } from "../components/FormControls";
import { MonthPicker } from "../components/MonthPicker";
import { ScreenContainer } from "../components/ScreenContainer";
import { useTheme } from "../providers/ThemeProvider";
import { useFinanceStore } from "../store/useFinanceStore";
import { getColorEntry } from "../constants/categoryColors";
import { ICON_MAP } from "../constants/categoryIcons";
import { getMonthKey } from "../utils/date";
import { formatCurrency, getBudgetStatuses } from "../utils/finance";
import { sanitizeAmountInput } from "../utils/input";

export function BudgetScreen() {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { budgets, transactions, selectedMonth, setSelectedMonth, addBudget, deleteBudget, customCategories } = useFinanceStore();
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [category, setCategory] = useState<string>("Housing");
  const [amount, setAmount] = useState<string>("");

  const months = useMemo(
    () =>
      Array.from(
        new Set([
          selectedMonth,
          ...transactions.map((transaction) => getMonthKey(transaction.date)),
          ...budgets.map((budget) => budget.month)
        ])
      ).sort(),
    [budgets, selectedMonth, transactions]
  );

  const statuses = getBudgetStatuses(budgets, transactions, selectedMonth);
  const totals = statuses.reduce(
    (acc, status) => {
      acc.budget += status.budget;
      acc.actual += status.actual;
      return acc;
    },
    { budget: 0, actual: 0 }
  );

  function submit() {
    const parsed = Number(amount);
    if (Number.isNaN(parsed) || parsed <= 0) {
      Alert.alert("Invalid budget", "Please enter a positive number for the monthly budget.");
      return;
    }
    addBudget({ month: selectedMonth, category, amount: parsed });
    
    setAmount("");
    setShowAddModal(false);
  }

  function copyPreviousMonth() {
    const previousMonths = budgets
      .map((b) => b.month)
      .filter((m) => m < selectedMonth)
      .sort()
      .reverse();

    const sourceMonth = previousMonths[0];
    if (!sourceMonth) {
      Alert.alert("No previous budgets", "There are no budgets from a previous month to copy.");
      return;
    }

    const sourceBudgets = budgets.filter((b) => b.month === sourceMonth);
    const existingCategories = new Set(
      budgets.filter((b) => b.month === selectedMonth).map((b) => b.category)
    );

    const toAdd = sourceBudgets.filter((b) => !existingCategories.has(b.category));
    if (!toAdd.length) {
      Alert.alert("Already copied", `All categories from ${sourceMonth} are already set for this month.`);
      return;
    }

    for (const budget of toAdd) {
      addBudget({ month: selectedMonth, category: budget.category, amount: budget.amount });
    }

    Alert.alert("Budgets copied", `Copied ${toAdd.length} categor${toAdd.length === 1 ? "y" : "ies"} from ${sourceMonth}.`);
  }

  // Pie Chart Data
  const donutData = totals.budget > 0 ? [
    { value: totals.actual, color: "#06B6D4" },
    { value: Math.max(totals.budget - totals.actual, 0), color: theme.colors.surfaceMuted }
  ] : [{ value: 1, color: theme.colors.surfaceMuted }];

  return (
    <View style={styles.mainWrapper}>
      <ScreenContainer>
        <View style={styles.monthPickerWrap}>
          <MonthPicker months={months} selectedMonth={selectedMonth} onChange={setSelectedMonth} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Central Donut Chart */}
          <View style={styles.donutContainer}>
            <PieChart
              donut
              radius={100}
              innerRadius={80}
              data={donutData}
              innerCircleColor={theme.colors.background}
              centerLabelComponent={() => (
                <View style={styles.donutCenter}>
                  <Text style={styles.donutCenterLabel}>Total Spent</Text>
                  <Text style={styles.donutCenterValue}>{formatCurrency(totals.actual).replace("RM ", "RM")}</Text>
                  <Text style={styles.donutCenterSub}>of {formatCurrency(totals.budget)}</Text>
                </View>
              )}
            />
          </View>

          {/* Categories Title */}
          <Text style={styles.sectionTitle}>Categories</Text>

          {/* Category Cards */}
          <View style={styles.categoriesList}>
            {statuses.length ? (
              statuses.map((status) => {
                const ratio = status.budget > 0 ? status.actual / status.budget : 0;
                const percent = Math.round(ratio * 100);
                const fillWidth = `${Math.min(Math.max(ratio, 0), 1) * 100}%` as const;
                
                const customCat = customCategories.find(c => c.name === status.category && c.type === "expense");
                const IconComp = customCat ? (ICON_MAP[customCat.icon] ?? ICON_MAP["Wallet"]) : ICON_MAP["Wallet"];
                const colorEntry = customCat
                  ? getColorEntry(customCat.color)
                  : { bg: theme.colors.surfaceMuted, color: theme.colors.textMuted };

                return (
                  <View key={status.budgetId} style={styles.categoryCard}>
                    <View style={styles.categoryHeader}>
                      <View style={[styles.catIconWrap, { backgroundColor: colorEntry.bg }]}>
                        <IconComp color={colorEntry.color} size={20} strokeWidth={2.1} />
                      </View>
                      <View style={styles.categoryInfo}>
                        <Text style={styles.categoryName}>{status.category}</Text>
                        <Text style={[styles.categoryLeft, status.isOverBudget && styles.textDanger]}>
                          {status.isOverBudget ? `Over: ${formatCurrency(Math.abs(status.remaining))}` : `Left: ${formatCurrency(status.remaining)}`}
                        </Text>
                      </View>
                      <View style={styles.categoryAmounts}>
                        <Text style={styles.categoryTotal}>
                          <Text style={styles.categoryActual}>{formatCurrency(status.actual)}</Text> / {formatCurrency(status.budget)}
                        </Text>
                        <Pressable onPress={() => deleteBudget(status.budgetId)} style={styles.deleteBtn}>
                           <X color={theme.colors.danger} size={16} />
                        </Pressable>
                      </View>
                    </View>
                    
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: fillWidth },
                          status.isOverBudget && styles.progressFillDanger
                        ]}
                      />
                    </View>
                  </View>
                );
              })
            ) : (
              <Text style={styles.empty}>No budgets set for this month.</Text>
            )}
          </View>
        </ScrollView>
      </ScreenContainer>

      {/* FAB */}
      <Pressable style={styles.fab} onPress={() => setShowAddModal(true)}>
        <Edit2 color={theme.colors.surface} size={24} />
      </Pressable>

      {/* Add Budget Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent={true} onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Set Category Budget</Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <X color={theme.colors.text} size={24} />
              </Pressable>
            </View>
            <CategorySelectorField
              label="Category"
              builtInOptions={[...EXPENSE_CATEGORIES]}
              value={category}
              onChange={setCategory}
              categoryType="expense"
              fixedType
            />
            <LabeledInput
              label="Budget Amount"
              value={amount}
              onChangeText={(value) => setAmount(sanitizeAmountInput(value))}
              placeholder="0.00"
              keyboardType="decimal-pad"
              inputMode="decimal"
            />
            <View style={styles.modalActions}>
              <Pressable onPress={submit} style={[styles.primaryButton, {flex: 1}]}>
                <Text style={styles.primaryButtonLabel}>Save</Text>
              </Pressable>
              <Pressable onPress={copyPreviousMonth} style={[styles.copyButton, {flex: 1}]}>
                <Text style={styles.copyButtonLabel}>Copy Prior</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: "transparent",
  },
  monthPickerWrap: {
    alignItems: "center",
    marginVertical: 10,
  },
  scrollContent: {
    paddingBottom: 140, // Space for FAB + Navigation bar
    paddingHorizontal: 20,
    gap: 24,
  },
  donutContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
  },
  donutCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  donutCenterLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 12,
    color: theme.colors.textMuted,
    marginBottom: 4,
  },
  donutCenterValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 28,
    fontWeight: "800",
    color: theme.colors.text,
  },
  donutCenterSub: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 12,
    color: theme.colors.textSubtle,
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.text,
    marginTop: 8,
  },
  categoriesList: {
    gap: 16,
  },
  categoryCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    padding: 16,
    gap: 16,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  catIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "700",
  },
  categoryLeft: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 13,
    color: "#06B6D4",
    marginTop: 4,
  },
  textDanger: {
    color: theme.colors.danger,
  },
  categoryAmounts: {
    alignItems: "flex-end",
    gap: 6
  },
  categoryTotal: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  categoryActual: {
    color: theme.colors.text,
  },
  deleteBtn: {
    padding: 4,
  },
  progressTrack: {
    height: 8,
    backgroundColor: theme.colors.backgroundMuted,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#06B6D4",
    borderRadius: 4,
  },
  progressFillDanger: {
    backgroundColor: theme.colors.danger,
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    textAlign: "center",
    marginTop: 24,
  },
  fab: {
    position: "absolute",
    bottom: 120, // Raised to avoid bottom navigation bar
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#06B6D4",
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(2, 6, 23, 0.8)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 48,
    gap: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  modalTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8
  },
  primaryButton: {
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
  },
  primaryButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontWeight: "800",
    fontSize: 16,
  },
  copyButton: {
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
  },
  copyButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontWeight: "800",
    fontSize: 16,
  },
});
