import * as ImagePicker from "expo-image-picker";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import {
  BriefcaseBusiness,
  Calculator,
  Camera,
  CarFront,
  CircleDollarSign,
  Edit3,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  ImagePlus,
  Plane,
  ScanSearch,
  Shield,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Tv,
  UtensilsCrossed,
  Wallet,
  X,
  Zap
} from "lucide-react-native";

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../constants/categories";
import { DateField, CategorySelectorField, LabeledInput, SegmentedField } from "../components/FormControls";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { SplitBillModal } from "../components/SplitBillModal";
import { scanTransactionFromImage } from "../services/receiptScanner";
import { useResponsive } from "../hooks/useResponsive";
import { triggerBouncyLayout } from "../utils/animations";
import { useTheme } from "../providers/ThemeProvider";
import { Transaction, ReceiptItem } from "../types/finance";
import { useFinanceStore } from "../store/useFinanceStore";
import { getCurrentDateISO } from "../utils/date";
import { formatCurrency } from "../utils/finance";
import { sanitizeAmountInput } from "../utils/input";

type DraftState = {
  date: string;
  amount: string;
  category: string;
  type: "income" | "expense";
  description: string;
};

type ScanBannerState = {
  previewUri?: string;
  sourceLabel: string;
  merchantName?: string;
  message: string;
};

type ActivityFilter = "all" | "income" | "expense";
type SortOption = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

const initialDraft: DraftState = {
  date: getCurrentDateISO(),
  amount: "",
  category: "Salary",
  type: "income",
  description: ""
};

const FILTERS: Array<{ key: ActivityFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "income", label: "Income" },
  { key: "expense", label: "Expense" }
];

const SORT_OPTIONS: Array<{ key: SortOption; label: string }> = [
  { key: "date-desc", label: "Date (Newest)" },
  { key: "date-asc", label: "Date (Oldest)" },
  { key: "amount-desc", label: "Amount (Highest)" },
  { key: "amount-asc", label: "Amount (Lowest)" }
];



function formatAmountDraft(amount: number) {
  return amount.toFixed(2);
}

function getActivityVisual(transaction: Transaction, theme: any) {
  if (transaction.type === "income") {
    switch (transaction.category) {
      case "Salary":
        return { icon: CircleDollarSign, color: theme.colors.success, background: theme.colors.categoryIncomeBg };
      case "Bonus":
        return { icon: Wallet, color: theme.colors.success, background: theme.colors.categoryIncomeBg };
      case "Freelance":
        return { icon: BriefcaseBusiness, color: theme.colors.info, background: theme.colors.categoryFreelanceBg };
      case "Investment":
        return { icon: TrendingUp, color: theme.colors.info, background: theme.colors.categoryFreelanceBg };
      case "Gift":
        return { icon: Gift, color: theme.colors.warning, background: theme.colors.warningSoft };
      case "Other Income":
        return { icon: HandCoins, color: theme.colors.success, background: theme.colors.categoryIncomeBg };
      default:
        return { icon: Wallet, color: theme.colors.success, background: theme.colors.categoryIncomeBg };
    }
  }

  switch (transaction.category) {
    case "Housing":
      return { icon: Home, color: "#F97316", background: theme.colors.categoryTravelBg };
    case "Food":
      return { icon: UtensilsCrossed, color: "#F97316", background: theme.colors.categoryTravelBg };
    case "Transport":
      return { icon: CarFront, color: theme.colors.primary, background: theme.colors.primaryTint };
    case "Utilities":
      return { icon: Zap, color: theme.colors.warning, background: theme.colors.warningSoft };
    case "Insurance":
      return { icon: Shield, color: theme.colors.primary, background: theme.colors.primaryTint };
    case "Healthcare":
      return { icon: HeartPulse, color: theme.colors.danger, background: theme.colors.dangerSoft };
    case "Shopping":
      return { icon: ShoppingBag, color: theme.colors.primary, background: theme.colors.primaryTint };
    case "Entertainment":
      return { icon: Tv, color: theme.colors.info, background: theme.colors.infoSoft };
    case "Education":
      return { icon: GraduationCap, color: theme.colors.primary, background: theme.colors.primaryTint };
    case "Travel":
      return { icon: Plane, color: theme.colors.info, background: theme.colors.infoSoft };
    case "Savings Goal":
      return { icon: Target, color: theme.colors.success, background: theme.colors.categoryIncomeBg };
    default:
      return { icon: Wallet, color: theme.colors.textMuted, background: theme.colors.surfaceRaised };
  }
}

export function TransactionsScreen() {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { transactions, addTransaction, updateTransaction, deleteTransaction } = useFinanceStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftState>(initialDraft);
  const [scanInProgress, setScanInProgress] = useState(false);
  const [showSourceChooser, setShowSourceChooser] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanBanner, setScanBanner] = useState<ScanBannerState | null>(null);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("date-desc");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [scannedItems, setScannedItems] = useState<ReceiptItem[]>([]);

  const categories = useMemo(
    () => (draft.type === "income" ? [...INCOME_CATEGORIES] : [...EXPENSE_CATEGORIES]),
    [draft.type]
  );
  const filteredTransactions = useMemo(() => {
    let list = transactions;

    if (activityFilter === "expense") {
      list = list.filter((t) => t.type === "expense");
    } else if (activityFilter === "income") {
      list = list.filter((t) => t.type === "income");
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((t) => {
        const categoryMatch = t.category.toLowerCase().includes(q);
        const descriptionMatch = (t.description ?? "").toLowerCase().includes(q);
        const amountMatch = t.amount.toString().includes(q);
        const formattedAmountMatch = formatCurrency(t.amount).toLowerCase().includes(q);
        const dateMatch = t.date.includes(q);
        const typeMatch = t.type.toLowerCase().includes(q);

        return categoryMatch || descriptionMatch || amountMatch || formattedAmountMatch || dateMatch || typeMatch;
      });
    }

    list = [...list].sort((a, b) => {
      if (sortBy === "date-desc") {
        return b.date.localeCompare(a.date);
      }
      if (sortBy === "date-asc") {
        return a.date.localeCompare(b.date);
      }
      if (sortBy === "amount-desc") {
        return b.amount - a.amount;
      }
      if (sortBy === "amount-asc") {
        return a.amount - b.amount;
      }
      return 0;
    });

    return list;
  }, [activityFilter, searchQuery, sortBy, transactions]);

  function resetForm(type: DraftState["type"] = "income") {
    setDraft({
      date: getCurrentDateISO(),
      amount: "",
      category: type === "income" ? "Salary" : "Housing",
      type,
      description: ""
    });
    setEditingId(null);
    setShowSourceChooser(false);
    setScanError(null);
    setScanBanner(null);
    setScannedItems([]);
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
      if (Platform.OS === "web") {
        window.alert("Transaction updated successfully.");
      } else {
        Alert.alert("Success", "Transaction updated successfully.");
      }
    } else {
      addTransaction(payload);
      if (Platform.OS === "web") {
        window.alert("Transaction added successfully.");
      } else {
        Alert.alert("Success", "Transaction added successfully.");
      }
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
    setScanBanner(null);
    setScanError(null);
    setShowSourceChooser(false);
    setScannedItems([]);
  }

  async function ensureSourcePermission(source: "camera" | "library") {
    if (Platform.OS === "web") {
      return true;
    }

    const permission =
      source === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permission.granted) {
      return true;
    }

    const message =
      source === "camera"
        ? "Camera permission is required to scan a receipt."
        : "Photo library permission is required to import a screenshot or receipt.";

    setScanError(message);
    Alert.alert("Permission Required", message);
    return false;
  }

  async function startScanFromSource(source: "camera" | "library") {
    setShowSourceChooser(false);
    setScanError(null);

    const hasPermission = await ensureSourcePermission(source);
    if (!hasPermission) {
      return;
    }

    const pickerOptions: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.55,
      base64: true
    };

    let pickerResult;
    try {
      pickerResult =
        source === "camera"
          ? await ImagePicker.launchCameraAsync(pickerOptions)
          : await ImagePicker.launchImageLibraryAsync(pickerOptions);
    } catch (error) {
      console.error("[TransactionsScreen] Picker threw:", error);
      const message = error instanceof Error ? error.message : "Image picker failed.";
      setScanError(message);
      Alert.alert("Picker Error", message);
      return;
    }

    if (pickerResult.canceled) {
      return;
    }

    const asset = pickerResult.assets?.[0];
    if (!asset) {
      setScanError("No image was selected.");
      return;
    }

    setScanInProgress(true);

    try {
      const result = await scanTransactionFromImage(asset);

      setEditingId(null);
      setDraft({
        date: result.date,
        amount: formatAmountDraft(result.totalAmount),
        category: result.category,
        type: result.type,
        description: result.description ?? ""
      });
      setScanBanner({
        previewUri: asset.uri,
        sourceLabel: source === "camera" ? "Camera Capture" : "Gallery Import",
        merchantName: result.merchantName,
        message: "AI extracted the transaction details. Review them before saving."
      });
      setScannedItems(result.items || []);
    } catch (error: unknown) {
      console.error("[TransactionsScreen] Receipt scan failed:", error);
      const message = error instanceof Error ? error.message : "Failed to analyze the selected image.";
      setScanError(message);
      Alert.alert("Scanner Error", message);
    } finally {
      setScanInProgress(false);
    }
  }

  function toggleSourceChooser() {
    if (scanInProgress) {
      return;
    }

    if (Platform.OS === "web") {
      void startScanFromSource("library");
      return;
    }

    setShowSourceChooser((current) => !current);
  }

  return (
    <ScreenContainer>
      <SectionCard
        title={editingId ? "Edit Transaction" : "Add Transaction"}
        subtitle="Keep entries fast: date, amount, category, and an optional note."
      >
        <View style={styles.scannerCard}>
          <View style={styles.scannerHeader}>
            <View style={styles.scannerBadge}>
              <Sparkles color={theme.colors.surface} size={16} strokeWidth={2.2} />
            </View>
            <View style={styles.scannerCopy}>
              <Text style={styles.scannerTitle}>Local Scanner</Text>
              <Text style={styles.scannerSubtitle}>
                Scan locally, then extract items and details with AI — faster and cheaper.
              </Text>
            </View>
          </View>

          <View style={styles.scannerActionRow}>
            <Pressable
              onPress={toggleSourceChooser}
              disabled={scanInProgress}
              style={[styles.scannerButton, scanInProgress && styles.disabledButton]}
            >
              <ScanSearch color={theme.colors.surface} size={18} strokeWidth={2.2} />
              <Text style={styles.scannerButtonLabel}>
                {Platform.OS === "web" ? "Upload Receipt" : "Scan Receipt"}
              </Text>
            </Pressable>
            {scanInProgress ? <ActivityIndicator color={theme.colors.primary} size="small" /> : null}
          </View>

          {showSourceChooser ? (
            <View style={styles.sourceChooser}>
              <Pressable
                onPress={() => void startScanFromSource("camera")}
                disabled={scanInProgress}
                style={[styles.sourceButton, scanInProgress && styles.disabledButton]}
              >
                <Camera color={theme.colors.primary} size={18} strokeWidth={2.1} />
                <Text style={styles.sourceButtonLabel}>Take Photo</Text>
              </Pressable>
              <Pressable
                onPress={() => void startScanFromSource("library")}
                disabled={scanInProgress}
                style={[styles.sourceButton, scanInProgress && styles.disabledButton]}
              >
                <ImagePlus color={theme.colors.primary} size={18} strokeWidth={2.1} />
                <Text style={styles.sourceButtonLabel}>Choose From Gallery</Text>
              </Pressable>
            </View>
          ) : null}

          {scanBanner ? (
            <View style={styles.scanBanner}>
              {scanBanner.previewUri ? (
                <Image source={{ uri: scanBanner.previewUri }} style={styles.scanPreview} />
              ) : null}
              <View style={styles.scanBannerCopy}>
                <Text style={styles.scanBannerEyebrow}>{scanBanner.sourceLabel}</Text>
                <Text style={styles.scanBannerTitle}>{scanBanner.message}</Text>
                {scanBanner.merchantName ? (
                  <Text style={styles.scanBannerMeta}>Merchant: {scanBanner.merchantName}</Text>
                ) : null}
              </View>
              <Pressable onPress={() => resetForm(draft.type)} style={styles.dismissButton}>
                <X color={theme.colors.textMuted} size={16} strokeWidth={2.2} />
              </Pressable>
            </View>
          ) : null}

          {scanError ? <Text style={styles.scanError}>{scanError}</Text> : null}
        </View>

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
        <DateField
          label="Date"
          value={draft.date}
          onChange={(value) => setDraft((current) => ({ ...current, date: value }))}
        />
        <LabeledInput
          label="Amount"
          value={draft.amount}
          onChangeText={(value) =>
            setDraft((current) => ({ ...current, amount: sanitizeAmountInput(value) }))
          }
          placeholder="0.00"
          keyboardType="decimal-pad"
          inputMode="decimal"
          rightAccessory={
            draft.type === "expense" ? (
              <Pressable
                onPress={() => setShowSplitModal(true)}
                style={{ padding: 4 }}
                accessibilityRole="button"
                accessibilityLabel="Split Bill Calculator"
              >
                <Calculator color={theme.colors.textMuted} size={20} strokeWidth={2} />
              </Pressable>
            ) : undefined
          }
        />
        <CategorySelectorField
          label="Category"
          builtInOptions={categories}
          value={draft.category}
          onChange={(value) => setDraft((current) => ({ ...current, category: value }))}
          categoryType={draft.type}
        />
        <LabeledInput
          label="Description"
          value={draft.description}
          onChangeText={(value) => setDraft((current) => ({ ...current, description: value }))}
          placeholder="Optional note"
          autoCapitalize="sentences"
        />

        <View style={styles.formActions}>
          <Pressable onPress={submit} style={[styles.actionButton, styles.primaryButton]}>
            <Text style={styles.primaryButtonLabel}>
              {editingId ? "Save Changes" : "Add Transaction"}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => resetForm(draft.type)}
            style={[styles.actionButton, styles.secondaryButton]}
          >
            <Text style={styles.secondaryButtonLabel}>
              {scanBanner ? "Clear AI Fill" : "Clear"}
            </Text>
          </Pressable>
        </View>
      </SectionCard>

      <SectionCard title="Recent Transactions" subtitle="Tap edit to update or remove an entry.">
        <View style={styles.activityHeader}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search transactions (category, detail, amount, date)…"
            placeholderTextColor={theme.colors.textSubtle}
            returnKeyType="search"
            clearButtonMode="while-editing"
            accessibilityLabel="Search transactions"
            accessibilityRole="search"
          />
          <View style={styles.filterRow}>
            {FILTERS.map((filter) => {
              const isActive = activityFilter === filter.key;
              return (
                <Pressable
                  key={filter.key}
                  onPress={() => {
                    triggerBouncyLayout();
                    setActivityFilter(filter.key);
                  }}
                  style={[styles.filterPill, isActive && styles.filterPillActive]}
                  accessibilityRole="radio"
                  accessibilityLabel={`Filter: ${filter.label}`}
                  accessibilityState={{ selected: isActive }}
                >
                  <Text style={[styles.filterLabel, isActive && styles.filterLabelActive]}>
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.sortContainer}>
            <Text style={styles.sortLabel}>Sort by:</Text>
            <View style={styles.sortRow}>
              {SORT_OPTIONS.map((opt) => {
                const isActive = sortBy === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      triggerBouncyLayout();
                      setSortBy(opt.key);
                    }}
                    style={[styles.sortPill, isActive && styles.sortPillActive]}
                    accessibilityRole="radio"
                    accessibilityLabel={`Sort by: ${opt.label}`}
                    accessibilityState={{ selected: isActive }}
                  >
                    <Text style={[styles.sortPillLabel, isActive && styles.sortPillLabelActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <FlatList
          data={filteredTransactions}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          initialNumToRender={15}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews
          style={styles.activityList}
          renderItem={({ item: transaction }) => {
            const visual = getActivityVisual(transaction, theme);
            const Icon = visual.icon;
            const isEditing = editingId === transaction.id;

            return (
              <View
                style={[styles.activityCard, isEditing && styles.activityCardActive]}
              >
                <Pressable onPress={() => startEdit(transaction)} style={styles.activityMain}>
                  <View style={[styles.activityIconWrap, { backgroundColor: visual.background }]}>
                    <Icon color={visual.color} size={24} strokeWidth={2.1} />
                  </View>

                  <View style={styles.activityCopy}>
                    <Text style={styles.activityTitle}>{transaction.category}</Text>
                    <Text style={styles.activityMeta}>
                      {transaction.date}
                      {transaction.description ? ` - ${transaction.description}` : ""}
                    </Text>
                  </View>

                  <View style={styles.activityAmountWrap}>
                    <Text
                      style={[
                        styles.activityAmount,
                        transaction.type === "income" ? styles.positive : styles.negative
                      ]}
                    >
                      {transaction.type === "income" ? "+" : "-"}
                      {formatCurrency(transaction.amount).replace("RM ", "RM")}
                    </Text>
                    <Text style={styles.activityHint}>{isEditing ? "Editing" : "Tap to edit"}</Text>
                  </View>
                </Pressable>

                {isEditing ? (
                  <View style={styles.activityFooter}>
                    <View style={styles.editingBadge}>
                      <Edit3 color={theme.colors.primary} size={14} strokeWidth={2.2} />
                      <Text style={styles.editingBadgeText}>Loaded into form</Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        if (Platform.OS === "web") {
                          if (window.confirm("Are you sure you want to remove this transaction?")) {
                            deleteTransaction(transaction.id);
                          }
                        } else {
                          Alert.alert(
                            "Confirm Delete",
                            "Are you sure you want to remove this transaction?",
                            [
                              { text: "Cancel", style: "cancel" },
                              { text: "Delete", style: "destructive", onPress: () => deleteTransaction(transaction.id) }
                            ]
                          );
                        }
                      }}
                      style={styles.deleteButton}
                    >
                      <Trash2 color={theme.colors.danger} size={15} strokeWidth={2.2} />
                      <Text style={styles.deleteButtonText}>Remove</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.empty}>No transactions match this filter yet.</Text>
          }
        />
      </SectionCard>

      <SplitBillModal
        visible={showSplitModal}
        onClose={() => setShowSplitModal(false)}
        initialTotal={draft.amount}
        initialItems={scannedItems}
        onApply={(amount, note) => {
          setDraft((d) => ({
            ...d,
            amount,
            description: d.description ? `${d.description} (${note})` : note
          }));
          setShowSplitModal(false);
        }}
      />
    </ScreenContainer>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  scannerCard: {
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: "rgba(70, 94, 144, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(174, 198, 255, 0.5)"
  },
  scannerHeader: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center"
  },
  scannerBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary
  },
  scannerCopy: {
    flex: 1,
    gap: 3
  },
  scannerTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontWeight: "800",
    fontSize: 16
  },
  scannerSubtitle: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 18
  },
  scannerActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  scannerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.colors.primary,
    ...theme.shadows.soft
  },
  scannerButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontWeight: "800"
  },
  sourceChooser: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  sourceButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.soft
  },
  sourceButtonLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.text,
    fontWeight: "700"
  },
  disabledButton: {
    opacity: 0.55
  },
  scanBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  scanPreview: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceRaised
  },
  scanBannerCopy: {
    flex: 1,
    gap: 3
  },
  scanBannerEyebrow: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontSize: 10,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    fontWeight: "700"
  },
  scanBannerTitle: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.text,
    fontWeight: "700",
    fontSize: 13,
    lineHeight: 18
  },
  scanBannerMeta: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 12,
    lineHeight: 17
  },
  dismissButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surfaceRaised
  },
  scanError: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.danger,
    fontSize: 13,
    lineHeight: 18
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap"
  },
  actionButton: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  primaryButton: {
    backgroundColor: theme.colors.primary,
    ...theme.shadows.soft
  },
  secondaryButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  primaryButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontWeight: "800"
  },
  secondaryButtonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontWeight: "800"
  },
  activityHeader: {
    gap: 12
  },
  searchInput: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 14,
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 14,
    color: theme.colors.text
  },
  filterRow: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap"
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: "transparent"
  },
  filterPillActive: {
    backgroundColor: theme.colors.surfaceRaised,
    borderColor: theme.colors.border
  },
  filterLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  filterLabelActive: {
    color: theme.colors.text
  },
  sortContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4
  },
  sortLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textSubtle,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: "700",
    minWidth: 50
  },
  sortRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
    flex: 1
  },
  sortPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  sortPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  sortPillLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: "600"
  },
  sortPillLabelActive: {
    color: theme.colors.surface
  },
  activityList: {
    gap: 18,
    paddingTop: 6
  },
  activityCard: {
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden",
    ...theme.shadows.soft
  },
  activityCardActive: {
    borderColor: "rgba(70, 94, 144, 0.45)",
    backgroundColor: "#FBFCFF"
  },
  activityMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 18
  },
  activityIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)"
  },
  activityCopy: {
    flex: 1,
    gap: 3
  },
  activityTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "800",
    color: theme.colors.text,
    fontSize: 17
  },
  activityMeta: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 19
  },
  activityAmountWrap: {
    alignItems: "flex-end",
    gap: 4,
    minWidth: 120
  },
  activityAmount: {
    fontFamily: "IBMPlexSans_700Bold",
    fontWeight: "800",
    fontSize: 18
  },
  activityHint: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textSubtle,
    fontSize: 12,
    fontWeight: "600"
  },
  activityFooter: {
    borderTopWidth: 1,
    borderTopColor: "#EEF2F8",
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  editingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.primaryTint
  },
  editingBadgeText: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.primary,
    fontWeight: "700",
    fontSize: 12
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.dangerSoft
  },
  deleteButtonText: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.danger,
    fontWeight: "700",
    fontSize: 12
  },
  empty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted
  },
  positive: {
    color: theme.colors.success
  },
  negative: {
    color: theme.colors.danger
  }
});
