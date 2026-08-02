import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import {
  BriefcaseBusiness,
  Calendar,
  CarFront,
  CircleDollarSign,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  Plane,
  Plus,
  Shield,
  ShoppingBag,
  Target,
  TrendingUp,
  Tv,
  UtensilsCrossed,
  Wallet,
  Zap
} from "lucide-react-native";
import { useState, type ChangeEvent, type CSSProperties } from "react";
import {
  KeyboardTypeOptions,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View
} from "react-native";

import { triggerBouncyLayout } from "../utils/animations";
import { useTheme } from "../providers/ThemeProvider";
import { getColorEntry } from "../constants/categoryColors";
import { ICON_MAP } from "../constants/categoryIcons";
import { CategoryPickerModal } from "./CategoryPickerModal";
import { useFinanceStore } from "../store/useFinanceStore";
import type { CustomCategory, TransactionType } from "../types/finance";

type InputProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  inputMode?: TextInputProps["inputMode"];
  maxLength?: number;
  autoCapitalize?: TextInputProps["autoCapitalize"];
  rightAccessory?: React.ReactNode;
};

function formatDateISO(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateISO(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return new Date();
  }

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed = new Date(year, month, day);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}


function getCategoryIcon(category: string) {
  switch (category) {
    case "Salary":
      return CircleDollarSign;
    case "Bonus":
      return Wallet;
    case "Freelance":
      return BriefcaseBusiness;
    case "Investment":
      return TrendingUp;
    case "Gift":
      return Gift;
    case "Other Income":
      return HandCoins;
    case "Housing":
      return Home;
    case "Food":
      return UtensilsCrossed;
    case "Transport":
      return CarFront;
    case "Utilities":
      return Zap;
    case "Insurance":
      return Shield;
    case "Healthcare":
      return HeartPulse;
    case "Shopping":
      return ShoppingBag;
    case "Entertainment":
      return Tv;
    case "Education":
      return GraduationCap;
    case "Travel":
      return Plane;
    case "Savings Goal":
      return Target;
    default:
      return Wallet;
  }
}

export function LabeledInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  inputMode,
  maxLength,
  autoCapitalize = "none",
  rightAccessory
}: InputProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          style={[styles.input, rightAccessory ? styles.inputWithAccessory : null]}
          placeholderTextColor={theme.colors.textSubtle}
          keyboardType={keyboardType}
          inputMode={inputMode}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
        />
        {rightAccessory ? (
          <View style={styles.rightAccessory}>{rightAccessory}</View>
        ) : null}
      </View>
    </View>
  );
}

type DateFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
};

export function DateField({ label, value, onChange, minimumDate, maximumDate }: DateFieldProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const [showIOSPicker, setShowIOSPicker] = useState(false);
  const selectedDate = parseDateISO(value);

  function handleDatePicked(date?: Date) {
    if (!date) {
      return;
    }
    onChange(formatDateISO(date));
  }

  function openPicker() {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        mode: "date",
        value: selectedDate,
        minimumDate,
        maximumDate,
        onChange: (event, date) => {
          if (event.type === "set") {
            handleDatePicked(date);
          }
        }
      });
      return;
    }

    if (Platform.OS === "ios") {
      setShowIOSPicker((current) => !current);
    }
  }

  if (Platform.OS === "web") {
    const webDateInputStyle: CSSProperties = {
      width: "100%",
      border: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface,
      borderRadius: 18,
      padding: "14px 44px 14px 16px",
      color: theme.colors.text,
      fontSize: 15,
      fontFamily: "IBMPlexSans_500Medium, sans-serif",
      boxSizing: "border-box",
      outline: "none",
      boxShadow: "0 8px 16px rgba(140, 152, 171, 0.08)"
    };
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.webInputWrap}>
          <input
            type="date"
            value={value}
            min={minimumDate ? formatDateISO(minimumDate) : undefined}
            max={maximumDate ? formatDateISO(maximumDate) : undefined}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
            style={webDateInputStyle}
          />
          <View pointerEvents="none" style={styles.webCalendarIcon}>
            <Calendar color={theme.colors.textSubtle} size={18} strokeWidth={2} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={openPicker} style={styles.input}>
        <View style={styles.dateRow}>
          <Text style={styles.dateValue}>{value}</Text>
          <Calendar color={theme.colors.textSubtle} size={18} strokeWidth={2} />
        </View>
      </Pressable>

      {Platform.OS === "ios" && showIOSPicker ? (
        <View style={styles.iosPickerWrap}>
          <DateTimePicker
            mode="date"
            value={selectedDate}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            display="spinner"
            onChange={(_, date) => handleDatePicked(date)}
          />
        </View>
      ) : null}
    </View>
  );
}

type SegmentedProps = {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
};

export function SegmentedField({ label, options, value, onChange }: SegmentedProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.segmentWrap}>
        {options.map((option) => (
          <Pressable
            key={option}
            style={[styles.segment, option === value && styles.segmentActive]}
            onPress={() => {
              triggerBouncyLayout();
              onChange(option);
            }}
          >
            <Text style={[styles.segmentLabel, option === value && styles.segmentLabelActive]}>
              {option}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

type IconSegmentedProps = {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
};

export function IconSegmentedField({ label, options, value, onChange }: IconSegmentedProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.iconSegmentWrap}
      >
        {options.map((option) => {
          const isActive = option === value;
          const Icon = getCategoryIcon(option);

          return (
            <Pressable
              key={option}
              onPress={() => {
                triggerBouncyLayout();
                onChange(option);
              }}
              style={[styles.iconSegment, isActive && styles.iconSegmentActive]}
            >
              <Icon
                color={isActive ? theme.colors.surface : theme.colors.primary}
                size={18}
                strokeWidth={2.1}
              />
              {isActive ? <Text style={styles.iconSegmentLabel}>{option}</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ─── CategorySelectorField ─────────────────────────────────────────────────────
// Merges built-in + custom categories in a scrollable row.
// Includes a "+" chip that opens CategoryPickerModal.

type CategorySelectorFieldProps = {
  label: string;
  /** List of built-in category name strings for the current transaction type */
  builtInOptions: string[];
  value: string;
  onChange: (value: string) => void;
  /** Controls which type the modal defaults to (and optionally locks) */
  categoryType: TransactionType;
  /** When true the type toggle inside the modal is hidden */
  fixedType?: boolean;
};

export function CategorySelectorField({
  label,
  builtInOptions,
  value,
  onChange,
  categoryType,
  fixedType = false
}: CategorySelectorFieldProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const { customCategories } = useFinanceStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CustomCategory | null>(null);

  // Only show custom categories that match the current type
  const relevantCustom = customCategories.filter((c) => c.type === categoryType);

  function openCreate() {
    setEditingCategory(null);
    setModalOpen(true);
  }

  function openEdit(cat: CustomCategory) {
    setEditingCategory(cat);
    setModalOpen(true);
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.iconSegmentWrap}
      >
        {/* Built-in categories */}
        {builtInOptions.map((option) => {
          const isActive = option === value;
          const Icon = getCategoryIcon(option);
          return (
            <Pressable
              key={option}
              onPress={() => {
                triggerBouncyLayout();
                onChange(option);
              }}
              style={[styles.iconSegment, isActive && styles.iconSegmentActive]}
            >
              <Icon
                color={isActive ? theme.colors.surface : theme.colors.primary}
                size={18}
                strokeWidth={2.1}
              />
              {isActive ? <Text style={styles.iconSegmentLabel}>{option}</Text> : null}
            </Pressable>
          );
        })}

        {/* Custom categories */}
        {relevantCustom.map((cat) => {
          const isActive = cat.name === value;
          const IconComp = ICON_MAP[cat.icon] ?? ICON_MAP["Wallet"];
          const colorEntry = getColorEntry(cat.color);
          return (
            <Pressable
              key={cat.id}
              onPress={() => {
                triggerBouncyLayout();
                onChange(cat.name);
              }}
              onLongPress={() => openEdit(cat)}
              style={[
                styles.iconSegment,
                isActive
                  ? { backgroundColor: colorEntry.color, ...theme.shadows.soft, minWidth: 120 }
                  : { backgroundColor: colorEntry.bg }
              ]}
            >
              <IconComp
                color={isActive ? "#fff" : colorEntry.color}
                size={18}
                strokeWidth={2.1}
              />
              {isActive ? (
                <Text style={styles.iconSegmentLabel}>{cat.name}</Text>
              ) : null}
            </Pressable>
          );
        })}

        {/* Add / manage custom category button */}
        <Pressable onPress={openCreate} style={styles.addCategoryChip}>
          <Plus color={theme.colors.primary} size={16} strokeWidth={2.5} />
          <Text style={styles.addCategoryLabel}>Custom</Text>
        </Pressable>
      </ScrollView>

      <CategoryPickerModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        editingCategory={editingCategory}
        fixedType={fixedType ? categoryType : undefined}
        onSaved={(saved) => onChange(saved.name)}
      />
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  field: {
    gap: 8
  },
  label: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1.4,
    fontWeight: "700"
  },
  input: {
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
  inputWrap: {
    position: "relative",
    justifyContent: "center"
  },
  inputWithAccessory: {
    paddingRight: 48
  },
  rightAccessory: {
    position: "absolute",
    right: 8,
    zIndex: 2,
    justifyContent: "center",
    alignItems: "center"
  },
  dateValue: {
    fontFamily: "IBMPlexSans_500Medium",
    color: theme.colors.text,
    fontSize: 15,
    paddingVertical: 2
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  iosPickerWrap: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: theme.colors.surface
  },
  webInputWrap: {
    position: "relative"
  },
  webCalendarIcon: {
    position: "absolute",
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: "center"
  },
  segmentWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  segment: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceRaised
  },
  segmentActive: {
    backgroundColor: theme.colors.primary
  },
  segmentLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.textMuted,
    fontWeight: "700",
    textTransform: "capitalize"
  },
  segmentLabelActive: {
    color: theme.colors.surface
  },
  iconSegmentWrap: {
    gap: 10,
    paddingRight: 8
  },
  iconSegment: {
    minWidth: 48,
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: theme.colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8
  },
  iconSegmentActive: {
    backgroundColor: theme.colors.primary,
    minWidth: 132,
    ...theme.shadows.soft
  },
  iconSegmentLabel: {
    fontFamily: "IBMPlexSans_600SemiBold",
    color: theme.colors.surface,
    fontWeight: "700"
  },
  addCategoryChip: {
    minWidth: 48,
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: theme.colors.primaryTint,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.primarySoft,
    borderStyle: "dashed"
  },
  addCategoryLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.primary,
    fontWeight: "700",
    fontSize: 12
  }
});
