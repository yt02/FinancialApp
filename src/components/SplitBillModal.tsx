import { useState, useMemo, useEffect } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { Calculator, Minus, Plus, X } from "lucide-react-native";

import { useTheme } from "../providers/ThemeProvider";
import { sanitizeAmountInput } from "../utils/input";
import { formatCurrency } from "../utils/finance";
import { ReceiptItem } from "../types/finance";

type InteractiveItem = {
  id: string;
  name: string;
  price: string;
  isMine: boolean;
};

type SplitBillModalProps = {
  visible: boolean;
  onClose: () => void;
  onApply: (amount: string, note: string) => void;
  initialTotal?: string;
  initialItems?: ReceiptItem[];
};

export function SplitBillModal({ visible, onClose, onApply, initialTotal, initialItems }: SplitBillModalProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const [tab, setTab] = useState<"even" | "item">("even");

  // Even Split State
  const [totalBill, setTotalBill] = useState("");
  const [peopleCount, setPeopleCount] = useState(2);

  // By Item State
  const [itemsList, setItemsList] = useState<InteractiveItem[]>([]);
  const [sharedCost, setSharedCost] = useState("");
  const [sharedPeopleCount, setSharedPeopleCount] = useState(2);
  const [percentageCharge, setPercentageCharge] = useState("");

  useEffect(() => {
    if (visible) {
      if (initialItems && initialItems.length > 0) {
        setTab("item");
        setItemsList(
          initialItems.map((item, i) => ({
            id: String(i),
            name: item.name,
            price: item.price.toString(),
            isMine: false
          }))
        );
      } else {
        setTab("even");
        setItemsList([{ id: "0", name: "Item", price: "", isMine: true }]);
      }
      setTotalBill(initialTotal || "");
      setSharedCost("");
      setPercentageCharge("");
      setPeopleCount(2);
      setSharedPeopleCount(2);
    }
  }, [visible, initialItems, initialTotal]);

  // Calculations
  const evenShare = useMemo(() => {
    const total = Number(totalBill) || 0;
    const count = Math.max(1, peopleCount);
    return total / count;
  }, [totalBill, peopleCount]);

  const itemShare = useMemo(() => {
    const sumMyItems = itemsList
      .filter((it) => it.isMine)
      .reduce((acc, val) => acc + (Number(val.price) || 0), 0);
    const shared = Number(sharedCost) || 0;
    const count = Math.max(1, sharedPeopleCount);
    const subtotalShare = sumMyItems + (shared / count);

    const percent = Number(percentageCharge) || 0;
    const multiplier = 1 + percent / 100;

    return subtotalShare * multiplier;
  }, [itemsList, sharedCost, sharedPeopleCount, percentageCharge]);

  const currentShare = tab === "even" ? evenShare : itemShare;

  function handleApply() {
    if (currentShare <= 0) {
      onClose();
      return;
    }
    const amountStr = currentShare.toFixed(2);
    const note =
      tab === "even"
        ? `Split ${peopleCount} ways`
        : `My items + shared costs split ${sharedPeopleCount} ways${
            percentageCharge ? ` (+${percentageCharge}% tax/tip)` : ""
          }`;
    
    onApply(amountStr, note);
  }

  function renderStepper(
    value: number,
    setValue: (val: number) => void,
    min = 1,
    max = 99
  ) {
    return (
      <View style={styles.stepperWrap}>
        <Pressable
          style={styles.stepperBtn}
          onPress={() => setValue(Math.max(min, value - 1))}
        >
          <Minus color={theme.colors.textMuted} size={18} strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.stepperValue}>{value}</Text>
        <Pressable
          style={styles.stepperBtn}
          onPress={() => setValue(Math.min(max, value + 1))}
        >
          <Plus color={theme.colors.textMuted} size={18} strokeWidth={2.5} />
        </Pressable>
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Calculator color={theme.colors.primary} size={20} strokeWidth={2} />
              <Text style={styles.title}>Split Calculator</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X color={theme.colors.textMuted} size={20} />
            </Pressable>
          </View>

          <View style={styles.tabs}>
            <Pressable
              style={[styles.tab, tab === "even" && styles.tabActive]}
              onPress={() => setTab("even")}
            >
              <Text style={[styles.tabLabel, tab === "even" && styles.tabLabelActive]}>
                Even Split (AA)
              </Text>
            </Pressable>
            <Pressable
              style={[styles.tab, tab === "item" && styles.tabActive]}
              onPress={() => setTab("item")}
            >
              <Text style={[styles.tabLabel, tab === "item" && styles.tabLabelActive]}>
                By Item
              </Text>
            </Pressable>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {tab === "even" ? (
              <View style={styles.formGroup}>
                <View style={styles.fieldRow}>
                  <Text style={styles.label}>Total Bill Amount</Text>
                  <TextInput
                    style={styles.inputLarge}
                    value={totalBill}
                    onChangeText={(val) => setTotalBill(sanitizeAmountInput(val))}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    placeholder="0.00"
                    placeholderTextColor={theme.colors.textSubtle}
                  />
                </View>
                <View style={styles.fieldRow}>
                  <Text style={styles.label}>Split with (Total People)</Text>
                  {renderStepper(peopleCount, setPeopleCount)}
                </View>
              </View>
            ) : (
              <View style={styles.formGroup}>
                <Text style={styles.label}>Select Your Items</Text>
                {itemsList.map((item, idx) => (
                  <View key={item.id} style={styles.itemRow}>
                    <Pressable
                      style={[styles.itemToggleBtn, item.isMine && styles.itemToggleBtnActive]}
                      onPress={() => {
                        const copy = [...itemsList];
                        copy[idx] = { ...copy[idx], isMine: !copy[idx].isMine };
                        setItemsList(copy);
                      }}
                    >
                      <Text style={[styles.itemToggleText, item.isMine && styles.itemToggleTextActive]} numberOfLines={2}>
                        {item.name || `Item ${idx + 1}`}
                      </Text>
                    </Pressable>
                    <TextInput
                      style={styles.inputItem}
                      value={item.price}
                      onChangeText={(newVal) => {
                        const copy = [...itemsList];
                        copy[idx] = { ...copy[idx], price: sanitizeAmountInput(newVal) };
                        setItemsList(copy);
                      }}
                      keyboardType="decimal-pad"
                      inputMode="decimal"
                      placeholder="Price"
                      placeholderTextColor={theme.colors.textSubtle}
                    />
                    {itemsList.length > 1 ? (
                      <Pressable
                        style={styles.removeItemBtn}
                        onPress={() => setItemsList(itemsList.filter((_, i) => i !== idx))}
                      >
                        <X color={theme.colors.danger} size={18} />
                      </Pressable>
                    ) : null}
                  </View>
                ))}
                <Pressable
                  style={styles.addItemBtn}
                  onPress={() => setItemsList([...itemsList, { id: String(Date.now()), name: "Item", price: "", isMine: true }])}
                >
                  <Plus color={theme.colors.primary} size={16} strokeWidth={2.5} />
                  <Text style={styles.addItemLabel}>Add Item</Text>
                </Pressable>

                <View style={styles.divider} />

                <View style={styles.fieldRow}>
                  <View style={styles.labelWrap}>
                    <Text style={styles.label}>Tax & Tip (%)</Text>
                    <Text style={styles.helpText}>Applied to your subtotal</Text>
                  </View>
                  <TextInput
                    style={styles.inputSmall}
                    value={percentageCharge}
                    onChangeText={(val) => setPercentageCharge(sanitizeAmountInput(val))}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    placeholder="0%"
                    placeholderTextColor={theme.colors.textSubtle}
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.fieldRow}>
                  <View style={styles.labelWrap}>
                    <Text style={styles.label}>Shared Costs</Text>
                    <Text style={styles.helpText}>Tax, Tip, Apps, etc.</Text>
                  </View>
                  <TextInput
                    style={styles.inputSmall}
                    value={sharedCost}
                    onChangeText={(val) => setSharedCost(sanitizeAmountInput(val))}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    placeholder="0.00"
                    placeholderTextColor={theme.colors.textSubtle}
                  />
                </View>
                <View style={styles.fieldRow}>
                  <Text style={styles.label}>Split Shared Among</Text>
                  {renderStepper(sharedPeopleCount, setSharedPeopleCount)}
                </View>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Your Share</Text>
              <Text style={styles.resultValue}>{formatCurrency(currentShare)}</Text>
            </View>
            <Pressable style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyBtnLabel}>Apply to Transaction</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(22, 28, 35, 0.4)",
    padding: 16
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.xxl,
    width: "100%",
    maxWidth: 420,
    maxHeight: "85%",
    overflow: "hidden",
    ...theme.shadows.executive
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  title: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 18,
    color: theme.colors.text,
    fontWeight: "800"
  },
  closeBtn: {
    padding: 6,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.pill
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: 24,
    gap: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderColor: theme.colors.border
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceRaised
  },
  tabActive: {
    backgroundColor: theme.colors.primary
  },
  tabLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: "600"
  },
  tabLabelActive: {
    color: theme.colors.surface
  },
  content: {
    padding: 24
  },
  formGroup: {
    gap: 20
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16
  },
  labelWrap: {
    flex: 1,
    gap: 2
  },
  label: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.text,
    fontSize: 15,
    flex: 1
  },
  helpText: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textSubtle,
    fontSize: 12
  },
  inputLarge: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 22,
    color: theme.colors.text,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minWidth: 120,
    textAlign: "right"
  },
  inputSmall: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 90,
    textAlign: "right"
  },
  stepperWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.pill,
    padding: 4
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...theme.shadows.soft
  },
  stepperValue: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 16,
    color: theme.colors.text,
    width: 32,
    textAlign: "center"
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  itemToggleBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "transparent"
  },
  itemToggleBtnActive: {
    backgroundColor: theme.colors.primaryTint,
    borderColor: theme.colors.primary
  },
  itemToggleText: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 14,
    color: theme.colors.textMuted
  },
  itemToggleTextActive: {
    color: theme.colors.primary
  },
  inputItem: {
    width: 90,
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    textAlign: "right"
  },
  removeItemBtn: {
    padding: 10,
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: 12
  },
  addItemBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: theme.colors.primaryTint,
    borderRadius: theme.radii.pill
  },
  addItemLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.primary,
    fontSize: 13
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 4
  },
  footer: {
    padding: 24,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
    gap: 16
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  resultLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textMuted,
    fontSize: 15,
    textTransform: "uppercase",
    letterSpacing: 1
  },
  resultValue: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontSize: 32,
    fontWeight: "800"
  },
  applyBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    ...theme.shadows.soft
  },
  applyBtnLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontSize: 16,
    fontWeight: "700"
  }
});
