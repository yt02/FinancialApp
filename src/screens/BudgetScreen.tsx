import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { EXPENSE_CATEGORIES } from "../constants/categories";
import { LabeledInput, SegmentedField } from "../components/FormControls";
import { MonthPicker } from "../components/MonthPicker";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { useFinanceStore } from "../store/useFinanceStore";
import { getMonthKey } from "../utils/date";
import { formatCurrency, getBudgetStatuses } from "../utils/finance";

export function BudgetScreen() {
  const { budgets, transactions, selectedMonth, setSelectedMonth, addBudget, deleteBudget } =
    useFinanceStore();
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

  function submit() {
    const parsed = Number(amount);
    if (Number.isNaN(parsed) || parsed <= 0) {
      Alert.alert("Invalid budget", "Please enter a positive number for the monthly budget.");
      return;
    }
    addBudget({ month: selectedMonth, category, amount: parsed });
    setAmount("");
  }

  return (
    <ScreenContainer>
      <MonthPicker months={months} selectedMonth={selectedMonth} onChange={setSelectedMonth} />

      <SectionCard title="Set Category Budget" subtitle="One budget per category per month.">
        <SegmentedField
          label="Category"
          options={[...EXPENSE_CATEGORIES].slice(0, 6)}
          value={category}
          onChange={setCategory}
        />
        <LabeledInput
          label="Budget Amount"
          value={amount}
          onChangeText={setAmount}
          placeholder="0.00"
        />
        <Pressable onPress={submit} style={styles.primaryButton}>
          <Text style={styles.primaryButtonLabel}>Save Budget</Text>
        </Pressable>
      </SectionCard>

      <SectionCard title="Budget Control" subtitle="Actual spend is matched by category and month.">
        <View style={styles.table}>
          {statuses.length ? (
            statuses.map((status) => (
              <View key={status.budgetId} style={styles.row}>
                <View style={styles.rowCopy}>
                  <Text style={styles.category}>{status.category}</Text>
                  <Text style={styles.meta}>
                    Budget {formatCurrency(status.budget)} -- Actual {formatCurrency(status.actual)}
                  </Text>
                </View>
                <View style={styles.rightCol}>
                  <Text style={[styles.remaining, status.isOverBudget && styles.overBudget]}>
                    {formatCurrency(status.remaining)}
                  </Text>
                  <Pressable onPress={() => deleteBudget(status.budgetId)}>
                    <Text style={styles.deleteLink}>Remove</Text>
                  </Pressable>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>No budgets for this month yet.</Text>
          )}
        </View>
      </SectionCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  primaryButton: {
    alignSelf: "flex-start",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#d36c3d"
  },
  primaryButtonLabel: {
    color: "#fff9f4",
    fontWeight: "800"
  },
  table: {
    gap: 12
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#efe5d7",
    paddingBottom: 12
  },
  rowCopy: {
    flex: 1,
    gap: 4
  },
  category: {
    color: "#1f1a15",
    fontWeight: "800"
  },
  meta: {
    color: "#726658",
    fontSize: 13
  },
  rightCol: {
    alignItems: "flex-end",
    gap: 8
  },
  remaining: {
    color: "#1f7a5a",
    fontWeight: "800"
  },
  overBudget: {
    color: "#b33b2e"
  },
  deleteLink: {
    color: "#b33b2e",
    fontWeight: "700"
  },
  empty: {
    color: "#726658"
  }
});
