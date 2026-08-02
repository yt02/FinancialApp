/**
 * CategoryPickerModal
 *
 * A reusable bottom-sheet-style modal for creating and editing custom categories.
 * Used by both TransactionsScreen and BudgetScreen via CategorySelectorField.
 *
 * Features:
 *  - Live animated preview badge (icon + color + shape)
 *  - Category name input
 *  - Income / Expense type toggle (hidden when fixedType is provided)
 *  - 9-group icon grid with section headers
 *  - 24-color swatch palette
 *  - 4 badge shape options (circle, rounded, squircle, diamond)
 *  - Edit mode: pre-fills all fields and shows a Delete button
 */
import { useEffect, useState } from "react";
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
import { Check, Trash2, X } from "lucide-react-native";

import { CATEGORY_COLORS, getColorEntry } from "../constants/categoryColors";
import { ICON_GROUPS, ICON_MAP } from "../constants/categoryIcons";
import { useTheme } from "../providers/ThemeProvider";
import { CategoryShape, CustomCategory, TransactionType } from "../types/finance";
import { useFinanceStore } from "../store/useFinanceStore";
import { triggerBouncyLayout } from "../utils/animations";

// ─── Types ────────────────────────────────────────────────────────────────────

type Props = {
  visible: boolean;
  onClose: () => void;
  /** When provided the modal opens in edit mode pre-filled with this category */
  editingCategory?: CustomCategory | null;
  /** Lock the type so the user cannot change it (e.g. when opened from BudgetScreen) */
  fixedType?: TransactionType;
  /** Called after save completes so the parent can e.g. auto-select the new name */
  onSaved?: (category: CustomCategory) => void;
};

// ─── Defaults ─────────────────────────────────────────────────────────────────

const DEFAULT_ICON = "Wallet";
const DEFAULT_COLOR = "indigo";
const DEFAULT_SHAPE: CategoryShape = "rounded";
const DEFAULT_TYPE: TransactionType = "expense";

// ─── Shape helpers ────────────────────────────────────────────────────────────

function getBadgeRadius(shape: CategoryShape): number {
  switch (shape) {
    case "circle":   return 999;
    case "rounded":  return 14;
    case "squircle": return 20;
    case "diamond":  return 8;
    default:         return 14;
  }
}

function ShapeLabel({ shape }: { shape: CategoryShape }) {
  const labels: Record<CategoryShape, string> = {
    circle:   "Circle",
    rounded:  "Rounded",
    squircle: "Squircle",
    diamond:  "Square"
  };
  return <>{labels[shape]}</>;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function CategoryPickerModal({
  visible,
  onClose,
  editingCategory,
  fixedType,
  onSaved
}: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { addCustomCategory, updateCustomCategory, deleteCustomCategory } = useFinanceStore();

  // ── Local form state ──────────────────────────────────────────────────────
  const [name,   setName]   = useState("");
  const [icon,   setIcon]   = useState(DEFAULT_ICON);
  const [color,  setColor]  = useState(DEFAULT_COLOR);
  const [shape,  setShape]  = useState<CategoryShape>(DEFAULT_SHAPE);
  const [type,   setType]   = useState<TransactionType>(DEFAULT_TYPE);
  const [nameError, setNameError] = useState(false);

  // Seed / reset when the modal opens or the editing target changes
  useEffect(() => {
    if (visible) {
      if (editingCategory) {
        setName(editingCategory.name);
        setIcon(editingCategory.icon);
        setColor(editingCategory.color);
        setShape(editingCategory.shape);
        setType(editingCategory.type);
      } else {
        setName("");
        setIcon(DEFAULT_ICON);
        setColor(DEFAULT_COLOR);
        setShape(DEFAULT_SHAPE);
        setType(fixedType ?? DEFAULT_TYPE);
      }
      setNameError(false);
    }
  }, [visible, editingCategory, fixedType]);

  // ── Derived values ────────────────────────────────────────────────────────
  const isEditing    = Boolean(editingCategory);
  const colorEntry   = getColorEntry(color);
  const PreviewIcon  = ICON_MAP[icon] ?? ICON_MAP[DEFAULT_ICON];
  const badgeRadius  = getBadgeRadius(shape);

  // ── Actions ───────────────────────────────────────────────────────────────
  function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError(true);
      return;
    }

    const draft = {
      name:  trimmed,
      icon,
      color,
      shape,
      type: fixedType ?? type
    };

    if (isEditing && editingCategory) {
      updateCustomCategory(editingCategory.id, draft);
      onSaved?.({ id: editingCategory.id, ...draft });
    } else {
      // We need the new ID — read it from store after adding
      const tempId = `cat-${Date.now()}`;
      addCustomCategory(draft);
      onSaved?.({ id: tempId, ...draft });
    }

    onClose();
  }

  function handleDelete() {
    if (!editingCategory) return;
    deleteCustomCategory(editingCategory.id);
    onClose();
  }

  function handleNameChange(value: string) {
    setName(value);
    if (nameError && value.trim()) setNameError(false);
  }

  function pickIcon(iconName: string) {
    triggerBouncyLayout();
    setIcon(iconName);
  }

  function pickColor(colorId: string) {
    triggerBouncyLayout();
    setColor(colorId);
  }

  function pickShape(s: CategoryShape) {
    triggerBouncyLayout();
    setShape(s);
  }

  // ── Render ────────────────────────────────────────────────────────────────
  const SHAPES: CategoryShape[] = ["circle", "rounded", "squircle", "diamond"];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {/* Scrim */}
      <Pressable style={styles.scrim} onPress={onClose} />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.sheet}
      >
        {/* ── Handle bar ── */}
        <View style={styles.handle} />

        {/* ── Header ── */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {isEditing ? "Edit Category" : "New Category"}
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close">
            <X color={theme.colors.textMuted} size={20} strokeWidth={2.2} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Live preview ── */}
          <View style={styles.previewSection}>
            <View style={[
              styles.previewBadge,
              { backgroundColor: colorEntry.bg, borderRadius: badgeRadius }
            ]}>
              <PreviewIcon color={colorEntry.color} size={28} strokeWidth={2} />
            </View>
            <View style={styles.previewMeta}>
              <Text style={styles.previewName} numberOfLines={1}>
                {name.trim() || "Category name"}
              </Text>
              <Text style={styles.previewSub}>
                {(fixedType ?? type) === "income" ? "Income" : "Expense"} · {colorEntry.label}
              </Text>
            </View>
          </View>

          {/* ── Name input ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Name</Text>
            <TextInput
              value={name}
              onChangeText={handleNameChange}
              placeholder="e.g. Gym, Subscriptions…"
              placeholderTextColor={theme.colors.textSubtle}
              style={[styles.nameInput, nameError && styles.nameInputError]}
              maxLength={32}
              autoCapitalize="words"
              returnKeyType="done"
            />
            {nameError ? (
              <Text style={styles.errorText}>Please enter a category name.</Text>
            ) : null}
          </View>

          {/* ── Type toggle (hidden when fixedType is set) ── */}
          {!fixedType ? (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Type</Text>
              <View style={styles.typeRow}>
                {(["income", "expense"] as TransactionType[]).map((t) => {
                  const isActive = type === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => { triggerBouncyLayout(); setType(t); }}
                      style={[styles.typePill, isActive && styles.typePillActive]}
                    >
                      <Text style={[styles.typePillLabel, isActive && styles.typePillLabelActive]}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* ── Shape picker ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Shape</Text>
            <View style={styles.shapeRow}>
              {SHAPES.map((s) => {
                const isActive = shape === s;
                const r = getBadgeRadius(s);
                return (
                  <Pressable
                    key={s}
                    onPress={() => pickShape(s)}
                    style={[styles.shapeOption, isActive && styles.shapeOptionActive]}
                    accessibilityLabel={`Shape: ${s}`}
                  >
                    <View style={[
                      styles.shapeSwatch,
                      { borderRadius: r, backgroundColor: isActive ? colorEntry.color : theme.colors.surfaceRaised }
                    ]} />
                    <Text style={[styles.shapeLabel, isActive && styles.shapeLabelActive]}>
                      <ShapeLabel shape={s} />
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* ── Color palette ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Color</Text>
            <View style={styles.colorGrid}>
              {CATEGORY_COLORS.map((c) => {
                const isActive = color === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => pickColor(c.id)}
                    style={[styles.colorSwatch, { backgroundColor: c.color }, isActive && styles.colorSwatchActive]}
                    accessibilityLabel={c.label}
                  >
                    {isActive ? (
                      <Check color="#fff" size={14} strokeWidth={3} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* ── Icon grid ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Icon</Text>
            {ICON_GROUPS.map((group) => (
              <View key={group.label}>
                <Text style={styles.iconGroupLabel}>{group.label}</Text>
                <View style={styles.iconGrid}>
                  {group.icons.map((iconName) => {
                    const IconComp = ICON_MAP[iconName];
                    if (!IconComp) return null;
                    const isActive = icon === iconName;
                    return (
                      <Pressable
                        key={iconName}
                        onPress={() => pickIcon(iconName)}
                        style={[
                          styles.iconCell,
                          {
                            backgroundColor: isActive ? colorEntry.bg : theme.colors.surfaceRaised,
                            borderRadius: badgeRadius > 18 ? 18 : badgeRadius,
                            borderWidth: isActive ? 2 : 0,
                            borderColor: isActive ? colorEntry.color : "transparent"
                          }
                        ]}
                        accessibilityLabel={iconName}
                      >
                        <IconComp
                          color={isActive ? colorEntry.color : theme.colors.textSubtle}
                          size={22}
                          strokeWidth={2}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>

          {/* ── Bottom padding ── */}
          <View style={{ height: 16 }} />
        </ScrollView>

        {/* ── Footer actions ── */}
        <View style={styles.footer}>
          {isEditing ? (
            <Pressable onPress={handleDelete} style={styles.deleteBtn} accessibilityLabel="Delete category">
              <Trash2 color={theme.colors.danger} size={18} strokeWidth={2.2} />
            </Pressable>
          ) : null}
          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelLabel}>Cancel</Text>
          </Pressable>
          <Pressable onPress={handleSave} style={styles.saveBtn}>
            <Check color={theme.colors.surface} size={16} strokeWidth={2.5} />
            <Text style={styles.saveLabel}>{isEditing ? "Save Changes" : "Create Category"}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const createStyles = (theme: any) => StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(14, 20, 34, 0.48)"
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: "92%",
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
    ...theme.shadows.executive
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    marginTop: 10,
    marginBottom: 6
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12
  },
  headerTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 17,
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
  // ── Scroll body ─────────────────────────────────────────────────────
  scroll: {
    flex: 1
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 20
  },
  // ── Preview ─────────────────────────────────────────────────────────
  previewSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: theme.colors.backgroundMuted,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  previewBadge: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center"
  },
  previewMeta: {
    flex: 1,
    gap: 3
  },
  previewName: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "800"
  },
  previewSub: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 12,
    color: theme.colors.textMuted
  },
  // ── Sections ────────────────────────────────────────────────────────
  section: {
    gap: 10
  },
  sectionLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.4,
    fontWeight: "700"
  },
  // ── Name input ──────────────────────────────────────────────────────
  nameInput: {
    fontFamily: "IBMPlexSans_500Medium",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: theme.colors.text,
    fontSize: 15,
    ...theme.shadows.soft
  },
  nameInputError: {
    borderColor: theme.colors.danger
  },
  errorText: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 12,
    color: theme.colors.danger,
    marginTop: -4
  },
  // ── Type toggle ─────────────────────────────────────────────────────
  typeRow: {
    flexDirection: "row",
    gap: 10
  },
  typePill: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceRaised,
    alignItems: "center"
  },
  typePillActive: {
    backgroundColor: theme.colors.primary
  },
  typePillLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textMuted,
    fontWeight: "700"
  },
  typePillLabelActive: {
    color: theme.colors.surface
  },
  // ── Shape picker ────────────────────────────────────────────────────
  shapeRow: {
    flexDirection: "row",
    gap: 10
  },
  shapeOption: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  shapeOptionActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryTint
  },
  shapeSwatch: {
    width: 28,
    height: 28
  },
  shapeLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 10,
    color: theme.colors.textMuted,
    fontWeight: "700"
  },
  shapeLabelActive: {
    color: theme.colors.primary
  },
  // ── Color grid ──────────────────────────────────────────────────────
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  colorSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center"
  },
  colorSwatchActive: {
    borderWidth: 3,
    borderColor: theme.colors.surface,
    ...theme.shadows.soft
  },
  // ── Icon grid ───────────────────────────────────────────────────────
  iconGroupLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    fontSize: 11,
    color: theme.colors.textSubtle,
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 6
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 4
  },
  iconCell: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center"
  },
  // ── Footer ──────────────────────────────────────────────────────────
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 36 : 20,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  deleteBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.dangerSoft,
    borderWidth: 1,
    borderColor: "rgba(216, 75, 91, 0.25)"
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 13,
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  cancelLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontWeight: "700"
  },
  saveBtn: {
    flex: 2,
    flexDirection: "row",
    gap: 8,
    borderRadius: 18,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    ...theme.shadows.soft
  },
  saveLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontWeight: "800"
  }
});
