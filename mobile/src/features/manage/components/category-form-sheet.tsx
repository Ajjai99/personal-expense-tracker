import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import FormSheet from "@/components/ui/form-sheet";
import IconInput from "@/components/ui/icon-input";
import SegmentedControl, { type SegmentOption } from "@/components/ui/segmented-control";
import { toApiError } from "@/services/api-error";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { Category, IconName } from "@/types/finance";

import { CATEGORY_COLORS, CATEGORY_ICONS, NAME_MAX_LENGTH, validateName } from "../manage-logic";

type Kind = Category["kind"];

const KIND_OPTIONS: SegmentOption<Kind>[] = [
  { label: "Expense", value: "expense" },
  { label: "Income", value: "income" },
];

interface CategoryFormSheetProps {
  visible: boolean;
  /** The category being edited, or undefined to create a new one. */
  category?: Category;
  /** Kind preselected for a new category. */
  initialKind?: Kind;
  onClose: () => void;
  /** Called after a successful save (with the new/updated category). */
  onSaved?: (category: Category) => void;
  /** Shows a "Delete category" button (edit mode only). */
  onDelete?: (category: Category) => void;
}

/**
 * Create / edit a category: name, expense/income (new only), icon and colour.
 * Render with a fresh `key` each time it opens so the fields start from `category`.
 */
export default function CategoryFormSheet({
  visible,
  category,
  initialKind = "expense",
  onClose,
  onSaved,
  onDelete,
}: CategoryFormSheetProps) {
  const addCategory = useFinanceStore((state) => state.addCategory);
  const editCategory = useFinanceStore((state) => state.editCategory);

  const [name, setName] = useState(category?.name ?? "");
  const [kind, setKind] = useState<Kind>(category?.kind ?? initialKind);
  const [icon, setIcon] = useState<IconName>(category?.icon ?? CATEGORY_ICONS[0]);
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    const problem = validateName(name);
    if (problem) {
      setError(problem);
      return;
    }

    setIsSaving(true);
    try {
      const values = { name: name.trim(), icon, color };
      // Save first, as its own statement: inside `onSaved?.(...)` the save would be
      // skipped entirely whenever no `onSaved` callback is passed.
      let saved: Category;
      if (category) {
        await editCategory(category.id, values);
        saved = { ...category, ...values };
      } else {
        saved = await addCategory({ ...values, kind });
      }
      onSaved?.(saved);
      onClose();
    } catch (saveError) {
      setError(toApiError(saveError).message);
      setIsSaving(false);
    }
  }

  return (
    <FormSheet
      visible={visible}
      title={category ? "Edit category" : "New category"}
      submitLabel={category ? "Save changes" : "Save category"}
      onSubmit={() => void handleSave()}
      onClose={onClose}
      isSubmitting={isSaving}
      error={error}
      destructiveLabel={category && onDelete ? "Delete category" : undefined}
      onDestructive={category && onDelete ? () => onDelete(category) : undefined}
    >
      {/* Live preview of how the category will look in lists */}
      <View style={styles.preview}>
        <View style={[styles.previewTile, { backgroundColor: `${color}26` }]}>
          <Ionicons name={icon} size={24} color={color} />
        </View>
        <Text style={styles.previewName} numberOfLines={1}>
          {name.trim() || "Category name"}
        </Text>
      </View>

      <IconInput
        icon="pricetag-outline"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        placeholder="Name, e.g. Pets"
        accessibilityLabel="Category name"
        maxLength={NAME_MAX_LENGTH}
        autoCapitalize="words"
      />

      {/* Kind can only be chosen when creating; transactions depend on it afterwards. */}
      {!category && (
        <SegmentedControl size="sm" options={KIND_OPTIONS} value={kind} onChange={setKind} />
      )}

      <View style={styles.section}>
        <Text style={styles.label}>Icon</Text>
        <View style={styles.grid}>
          {CATEGORY_ICONS.map((option) => {
            const selected = option === icon;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={`Icon ${option.replace(/-outline$/, "").replace(/-/g, " ")}`}
                accessibilityState={{ selected }}
                onPress={() => setIcon(option)}
                style={[styles.iconChoice, selected && { borderColor: color }]}
              >
                <Ionicons name={option} size={20} color={selected ? color : Colors.icon} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Colour</Text>
        <View style={styles.grid}>
          {CATEGORY_COLORS.map((option) => {
            const selected = option === color;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={`Colour ${option}`}
                accessibilityState={{ selected }}
                onPress={() => setColor(option)}
                style={[styles.swatch, { backgroundColor: option }, selected && styles.swatchSelected]}
              >
                {selected && <Ionicons name="checkmark" size={18} color={Colors.background} />}
              </Pressable>
            );
          })}
        </View>
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  previewTile: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  previewName: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
  section: {
    gap: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "600",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  iconChoice: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchSelected: {
    borderWidth: 3,
    borderColor: Colors.text,
  },
});
