import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import Chip from "@/components/ui/chip";
import FormSheet from "@/components/ui/form-sheet";
import IconInput from "@/components/ui/icon-input";
import { toApiError } from "@/services/api-error";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, FontSize, Spacing } from "@/theme";
import type { Budget, Category } from "@/types/finance";

import { limitToInput, parseLimitInput } from "../budget-logic";

interface BudgetFormSheetProps {
  visible: boolean;
  /** Budget being edited, or undefined to add one. */
  budget?: Budget;
  /** The edited budget's category (edit mode), for the title. */
  category?: Category;
  /** Expense categories without a budget yet (add mode). */
  availableCategories: Category[];
  onClose: () => void;
  /** Called after a successful save, before the sheet closes. */
  onSaved?: (mode: "created" | "updated") => void;
  /** Shows a "Delete budget" button (edit mode only). */
  onDelete?: (budget: Budget) => void;
}

/**
 * Add a budget (pick an expense category + monthly limit) or change an
 * existing budget's limit. Render with a fresh `key` each time it opens.
 */
export default function BudgetFormSheet({
  visible,
  budget,
  category,
  availableCategories,
  onClose,
  onSaved,
  onDelete,
}: BudgetFormSheetProps) {
  const addBudget = useFinanceStore((state) => state.addBudget);
  const editBudget = useFinanceStore((state) => state.editBudget);

  const [categoryId, setCategoryId] = useState(budget?.categoryId);
  const [limit, setLimit] = useState(budget ? limitToInput(budget.limit) : "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    if (!categoryId) {
      setError("Choose a category for this budget.");
      return;
    }
    const parsed = parseLimitInput(limit);
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }

    setIsSaving(true);
    try {
      if (budget) await editBudget(budget.id, parsed.paise);
      else await addBudget(categoryId, parsed.paise);
      onSaved?.(budget ? "updated" : "created");
      onClose();
    } catch (saveError) {
      setError(toApiError(saveError).message);
      setIsSaving(false);
    }
  }

  return (
    <FormSheet
      visible={visible}
      title={budget ? `${category?.name ?? "Budget"} budget` : "New budget"}
      submitLabel={budget ? "Save changes" : "Save budget"}
      onSubmit={() => void handleSave()}
      onClose={onClose}
      isSubmitting={isSaving}
      error={error}
      destructiveLabel={budget && onDelete ? "Delete budget" : undefined}
      onDestructive={budget && onDelete ? () => onDelete(budget) : undefined}
    >
      {/* The category can only be chosen when adding; to change it, delete and re-add. */}
      {!budget && (
        <View style={styles.section}>
          <Text style={styles.label}>Category</Text>
          {availableCategories.length === 0 ? (
            <Text style={styles.hint}>Every expense category already has a budget.</Text>
          ) : (
            <View style={styles.chips}>
              {availableCategories.map((option) => (
                <Chip
                  key={option.id}
                  label={option.name}
                  icon={option.icon}
                  selected={option.id === categoryId}
                  onPress={() => {
                    setCategoryId(option.id);
                    setError(null);
                  }}
                />
              ))}
            </View>
          )}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.label}>Monthly limit (₹)</Text>
        <IconInput
          icon="wallet-outline"
          value={limit}
          onChangeText={(text) => {
            setLimit(text);
            setError(null);
          }}
          placeholder="e.g. 20000"
          accessibilityLabel="Monthly limit in rupees"
          keyboardType="decimal-pad"
          maxLength={12}
          autoFocus={Boolean(budget)}
        />
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "600",
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.md,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
});
