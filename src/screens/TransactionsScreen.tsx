import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../constants/categories";
import { LabeledInput, SegmentedField } from "../components/FormControls";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { Transaction } from "../types/finance";
import { useFinanceStore } from "../store/useFinanceStore";
import { getCurrentDateISO } from "../utils/date";
import { formatCurrency } from "../utils/finance";

type DraftState = {
  date: string;
  amount: string;
  category: string;
  type: "income" | "expense";
  description: string;
};

const initialDraft: DraftState = {
  date: getCurrentDateISO(),
  amount: "",
  category: "Salary",
  type: "income",
  description: ""
};

export function TransactionsScreen() {
  const { transactions, addTransaction, updateTransaction, deleteTransaction } = useFinanceStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftState>(initialDraft);

  const categories = useMemo(
    () => (draft.type === "income" ? [...INCOME_CATEGORIES] : [...EXPENSE_CATEGORIES]),
    [draft.type]
  );

  function resetForm(type: DraftState["type"] = "income") {
    setDraft({
      date: getCurrentDateISO(),
      amount: "",
      category: type === "income" ? "Salary" : "Housing",
      type,
      description: ""
    });
    setEditingId(null);
  }

  function submit() {
    const amount = Number(draft.amount);
    if (!draft.date || Number.isNaN(amount) || amount <= 0 || !draft.category) {
      Alert.alert("Missing details", "Please enter a valid date, amount, and category.");
      return;
    }

    const payload = {
      date: draft.date,
      amount,
      category: draft.category,
      type: draft.type,
      description: draft.description.trim() || undefined
    } as const;

    if (editingId) {
      updateTransaction(editingId, payload);
    } else {
      addTransaction(payload);
    }

    resetForm(draft.type);
  }

  function startEdit(transaction: Transaction) {
    setEditingId(transaction.id);
    setDraft({
      date: transaction.date,
      amount: String(transaction.amount),
      category: transaction.category,
      type: transaction.type,
      description: transaction.description ?? ""
    });
  }

  return (
    <ScreenContainer>
      <SectionCard
        title={editingId ? "Edit Transaction" : "Add Transaction"}
        subtitle="Keep entries fast: date, amount, category, and an optional note."
      >
        <SegmentedField
          label="Type"
          options={["income", "expense"]}
          value={draft.type}
          onChange={(value) =>
            setDraft((current) => ({
              ...current,
              type: value as DraftState["type"],
              category: value === "income" ? "Salary" : "Housing"
            }))
          }
        />
        <LabeledInput
          label="Date"
          value={draft.date}
          onChangeText={(value) => setDraft((current) => ({ ...current, date: value }))}
          placeholder="YYYY-MM-DD"
        />
        <LabeledInput
          label="Amount"
          value={draft.amount}
          onChangeText={(value) => setDraft((current) => ({ ...current, amount: value }))}
          placeholder="0.00"
        />
        <SegmentedField
          label="Category"
          options={categories.slice(0, 6)}
          value={draft.category}
          onChange={(value) => setDraft((current) => ({ ...current, category: value }))}
        />
        <LabeledInput
          label="Description"
          value={draft.description}
          onChangeText={(value) => setDraft((current) => ({ ...current, description: value }))}
          placeholder="Optional note"
        />

        <View style={styles.formActions}>
          <Pressable onPress={submit} style={[styles.actionButton, styles.primaryButton]}>
            <Text style={styles.primaryButtonLabel}>
              {editingId ? "Save Changes" : "Add Transaction"}
            </Text>
          </Pressable>
          <Pressable onPress={() => resetForm(draft.type)} style={styles.actionButton}>
            <Text style={styles.secondaryButtonLabel}>Clear</Text>
          </Pressable>
        </View>
      </SectionCard>

      <SectionCard title="Recent Transactions" subtitle="Tap edit to update or remove an entry.">
        <View style={styles.list}>
          {transactions.map((transaction) => (
            <View key={transaction.id} style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>
                  {transaction.category} - {transaction.type}
                </Text>
                <Text style={styles.rowMeta}>
                  {transaction.date}
                  {transaction.description ? ` - ${transaction.description}` : ""}
                </Text>
              </View>
              <View style={styles.rowActions}>
                <Text
                  style={[
                    styles.rowAmount,
                    transaction.type === "income" ? styles.positive : styles.negative
                  ]}
                >
                  {transaction.type === "income" ? "+" : "-"}
                  {formatCurrency(transaction.amount).replace("RM ", "RM")}
                </Text>
                <View style={styles.inlineActions}>
                  <Pressable onPress={() => startEdit(transaction)}>
                    <Text style={styles.link}>Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => deleteTransaction(transaction.id)}>
                    <Text style={[styles.link, styles.deleteLink]}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
        </View>
      </SectionCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  formActions: {
    flexDirection: "row",
    gap: 10
  },
  actionButton: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#efe5d7"
  },
  primaryButton: {
    backgroundColor: "#d36c3d"
  },
  primaryButtonLabel: {
    color: "#fffaf5",
    fontWeight: "800"
  },
  secondaryButtonLabel: {
    color: "#574b3f",
    fontWeight: "800"
  },
  list: {
    gap: 12
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#efe5d7"
  },
  rowCopy: {
    flex: 1,
    gap: 4
  },
  rowTitle: {
    fontWeight: "800",
    color: "#1f1a15"
  },
  rowMeta: {
    color: "#726658",
    fontSize: 13
  },
  rowActions: {
    alignItems: "flex-end",
    gap: 8
  },
  rowAmount: {
    fontWeight: "800"
  },
  inlineActions: {
    flexDirection: "row",
    gap: 12
  },
  link: {
    color: "#365c8d",
    fontWeight: "700"
  },
  deleteLink: {
    color: "#b33b2e"
  },
  positive: {
    color: "#1f7a5a"
  },
  negative: {
    color: "#b33b2e"
  }
});
