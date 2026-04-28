import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View, Platform } from "react-native";

import { EXPENSE_CATEGORIES } from "../constants/categories";
import { CategorySelectorField, LabeledInput } from "../components/FormControls";
import { MonthPicker } from "../components/MonthPicker";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { useResponsive } from "../hooks/useResponsive";
import { theme } from "../theme";
import { useFinanceStore } from "../store/useFinanceStore";
import { getColorEntry } from "../constants/categoryColors";
import { ICON_MAP } from "../constants/categoryIcons";
import { getMonthKey } from "../utils/date";
import { formatCurrency, getBudgetStatuses } from "../utils/finance";
import { sanitizeAmountInput } from "../utils/input";



export function BudgetScreen() {
  const { budgets, transactions, selectedMonth, setSelectedMonth, addBudget, deleteBudget, customCategories } =
    useFinanceStore();
  const { isDesktop } = useResponsive();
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
  const totalRemaining = totals.budget - totals.actual;
  const overCount = statuses.filter((status) => status.isOverBudget).length;

  function submit() {
    const parsed = Number(amount);
    if (Number.isNaN(parsed) || parsed <= 0) {
      Alert.alert("Invalid budget", "Please enter a positive number for the monthly budget.");
      return;
    }
    addBudget({ month: selectedMonth, category, amount: parsed });
    
    if (Platform.OS === "web") {
      window.alert("Budget saved successfully.");
    } else {
      Alert.alert("Success", "Budget saved successfully.");
    }

    setAmount("");
  }

  function copyPreviousMonth() {
    // Find the most-recent month with budgets that is strictly before selectedMonth.
    const previousMonths = budgets
      .map((b) => b.month)
      .filter((m) => m < selectedMonth)
      .sort()
      .reverse();

    const sourceMonth = previousMonths[0];
    if (!sourceMonth) {
      Alert.alert(
        "No previous budgets",
        "There are no budgets from a previous month to copy."
      );
      return;
    }

    const sourceBudgets = budgets.filter((b) => b.month === sourceMonth);
    const existingCategories = new Set(
      budgets.filter((b) => b.month === selectedMonth).map((b) => b.category)
    );

    const toAdd = sourceBudgets.filter((b) => !existingCategories.has(b.category));
    if (!toAdd.length) {
      Alert.alert(
        "Already copied",
        `All categories from ${sourceMonth} are already set for this month.`
      );
      return;
    }

    for (const budget of toAdd) {
      addBudget({ month: selectedMonth, category: budget.category, amount: budget.amount });
    }

    Alert.alert(
      "Budgets copied",
      `Copied ${toAdd.length} categor${toAdd.length === 1 ? "y" : "ies"} from ${sourceMonth}.`
    );
  }

  return (
    <ScreenContainer>
      <MonthPicker months={months} selectedMonth={selectedMonth} onChange={setSelectedMonth} />

      <View style={[styles.summaryRow, isDesktop && styles.summaryRowDesktop]}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Budget</Text>
          <Text style={styles.summaryValue}>{formatCurrency(totals.budget)}</Text>
          <Text style={styles.summaryMeta}>{statuses.length} categories</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Spend</Text>
          <Text style={styles.summaryValue}>{formatCurrency(totals.actual)}</Text>
          <Text style={styles.summaryMeta}>
            {totals.budget > 0
              ? `${Math.round((totals.actual / totals.budget) * 100)}% of plan`
              : "No plan set"}
          </Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Remaining</Text>
          <Text
            style={[
              styles.summaryValue,
              totalRemaining < 0 ? styles.summaryValueDanger : styles.summaryValueSuccess
            ]}
          >
            {formatCurrency(totalRemaining)}
          </Text>
          <Text style={styles.summaryMeta}>
            {overCount > 0 ? `${overCount} over budget` : "All within budget"}
          </Text>
        </View>
      </View>

      <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
        <SectionCard
          title="Set Category Budget"
          subtitle="One budget per category per month."
          style={[styles.flexCard, isDesktop && styles.formCard]}
        >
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
          <Pressable
            onPress={submit}
            style={styles.primaryButton}
            accessibilityRole="button"
            accessibilityLabel="Save budget"
          >
            <Text style={styles.primaryButtonLabel}>Save Budget</Text>
          </Pressable>
          <Pressable
            onPress={copyPreviousMonth}
            style={styles.copyButton}
            accessibilityRole="button"
            accessibilityLabel="Copy budgets from previous month"
          >
            <Text style={styles.copyButtonLabel}>Copy Previous Month</Text>
          </Pressable>
        </SectionCard>

        <SectionCard
          title="Budget Control"
          subtitle="Actual spend is matched by category and month."
          style={styles.flexCard}
        >
          <View style={styles.table}>
            {statuses.length ? (
              statuses.map((status) => {
                const ratio = status.budget > 0 ? status.actual / status.budget : 0;
                const percent = Math.round(ratio * 100);
                const fillWidth = `${Math.min(Math.max(ratio, 0), 1) * 100}%` as const;
                return (
                  <View key={status.budgetId} style={styles.row}>
                    <View style={styles.rowHead}>
                      {/* Resolve custom category icon if one exists */}
                      {(() => {
                        const customCat = customCategories.find(
                          (c) => c.name === status.category && c.type === "expense"
                        );
                        if (customCat) {
                          const IconComp = ICON_MAP[customCat.icon] ?? ICON_MAP["Wallet"];
                          const colorEntry = getColorEntry(customCat.color);
                          return (
                            <View style={[styles.catIconWrap, { backgroundColor: colorEntry.bg }]}>
                              <IconComp color={colorEntry.color} size={16} strokeWidth={2.1} />
                            </View>
                          );
                        }
                        return null;
                      })()}
                      <Text style={styles.category}>{status.category}</Text>
                      <Text
                        style={[
                          styles.remaining,
                          status.isOverBudget && styles.overBudget
                        ]}
                      >
                        {formatCurrency(status.remaining)}
                      </Text>
                    </View>
                    <Text style={styles.meta}>
                      {formatCurrency(status.actual)} of {formatCurrency(status.budget)}
                      {status.budget > 0 ? ` • ${percent}%` : ""}
                    </Text>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: fillWidth },
                          status.isOverBudget && styles.progressFillDanger
                        ]}
                      />
                    </View>
                    <View style={styles.rowFooter}>
                      <Text
                        style={[
                          styles.statusPill,
                          status.isOverBudget ? styles.statusPillDanger : styles.statusPillSuccess
                        ]}
                      >
                        {status.isOverBudget ? "Over budget" : "On track"}
                      </Text>
                      <Pressable
                        onPress={() => deleteBudget(status.budgetId)}
                        style={styles.deletePill}
                      >
                        <Text style={styles.deleteLink}>Remove</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            ) : (
              <Text style={styles.empty}>No budgets for this month yet.</Text>
            )}
          </View>
        </SectionCard>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: "column",
    gap: 12
  },
  summaryRowDesktop: {
    flexDirection: "row"
  },
  summaryCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    gap: 6,
    ...theme.shadows.soft
  },
  catIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  summaryLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 10,
    color: theme.colors.primary,
    textTransform: "uppercase",
    letterSpacing: 1.4,
    fontWeight: "700"
  },
  summaryValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 22,
    color: theme.colors.text,
    fontWeight: "800"
  },
  summaryValueSuccess: {
    color: theme.colors.success
  },
  summaryValueDanger: {
    color: theme.colors.danger
  },
  summaryMeta: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 12,
    color: theme.colors.textMuted
  },
  layout: {
    flexDirection: "column",
    gap: 20
  },
  layoutDesktop: {
    flexDirection: "row",
    alignItems: "flex-start"
  },
  flexCard: {
    flex: 1
  },
  formCard: {
    maxWidth: 420
  },
  primaryButton: {
    alignSelf: "flex-start",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 13,
    backgroundColor: theme.colors.primary,
    ...theme.shadows.soft
  },
  primaryButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontWeight: "800"
  },
  copyButton: {
    alignSelf: "flex-start",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 13,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  copyButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontWeight: "700"
  },
  table: {
    gap: 12
  },
  row: {
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 20,
    padding: 14,
    backgroundColor: theme.colors.surface,
    ...theme.shadows.soft
  },
  rowHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  rowFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginTop: 4
  },
  category: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontWeight: "800"
  },
  meta: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 18
  },
  progressTrack: {
    height: 8,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceRaised,
    overflow: "hidden"
  },
  progressFill: {
    height: "100%",
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radii.pill
  },
  progressFillDanger: {
    backgroundColor: theme.colors.danger
  },
  remaining: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.success,
    fontWeight: "800"
  },
  overBudget: {
    color: theme.colors.danger
  },
  statusPill: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radii.pill,
    overflow: "hidden"
  },
  statusPillSuccess: {
    backgroundColor: theme.colors.successSoft,
    color: theme.colors.success
  },
  statusPillDanger: {
    backgroundColor: theme.colors.dangerSoft,
    color: theme.colors.danger
  },
  deletePill: {
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: theme.radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  deleteLink: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.danger,
    fontWeight: "700",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  }
});

