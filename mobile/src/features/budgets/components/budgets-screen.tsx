import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader from "@/components/layout/screen-header";
import EmptyState from "@/components/ui/empty-state";
import AddButton from "@/features/manage/components/add-button";
import { useGoHome } from "@/hooks/use-go-home";
import { toApiError } from "@/services/api-error";
import { showDialog } from "@/store/dialog-store";
import { useFinanceStore } from "@/store/finance-store";
import { useToastStore } from "@/store/toast-store";
import { Colors, Spacing } from "@/theme";
import type { Budget } from "@/types/finance";

import {
  buildBudgetOverview,
  canGoToNextMonth,
  categoriesWithoutBudget,
  shiftMonth,
} from "../budget-logic";
import BudgetCard from "./budget-card";
import BudgetFormSheet from "./budget-form-sheet";
import BudgetOverviewCard from "./budget-overview-card";
import MonthSwitcher from "./month-switcher";

/** Which form is open: a new budget, an existing one, or none. */
type Editor = { budget?: Budget } | null;

/**
 * Budget Status (from the Dashboard card): monthly limits per expense category,
 * how much is used, and what's safe to spend per day. Browse earlier months;
 * add, change or delete budgets. Edits and deletes finish on the Dashboard.
 */
export default function BudgetsScreen() {
  const goHome = useGoHome();
  const showToast = useToastStore((state) => state.show);
  const budgets = useFinanceStore((state) => state.budgets);
  const categories = useFinanceStore((state) => state.categories);
  const transactions = useFinanceStore((state) => state.transactions);
  const removeBudget = useFinanceStore((state) => state.removeBudget);

  // Fixed while the screen is open, so "days left" doesn't shift mid-session.
  const [now] = useState(() => new Date());
  const [month, setMonth] = useState(now);
  const [editor, setEditor] = useState<Editor>(null);
  const [editorKey, setEditorKey] = useState(0);

  const overview = buildBudgetOverview(budgets, transactions, categories, month, now);
  const available = categoriesWithoutBudget(categories, budgets);
  const categoryOf = (budget?: Budget) => categories.find((c) => c.id === budget?.categoryId);

  function openEditor(budget?: Budget) {
    setEditorKey((key) => key + 1);
    setEditor({ budget });
  }

  function confirmDelete(budget: Budget) {
    const name = categoryOf(budget)?.name ?? "this category";
    setEditor(null);
    showDialog(`Delete the ${name} budget?`, "Your transactions are not affected.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          removeBudget(budget.id)
            .then(() => goHome(`${name} budget deleted`))
            .catch((error) => showDialog("Couldn't delete budget", toApiError(error).message));
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader title="Budgets" />

      <ScrollView contentContainerStyle={styles.content}>
        <MonthSwitcher
          label={overview.month.label}
          onPrevious={() => setMonth((current) => shiftMonth(current, -1))}
          onNext={() => setMonth((current) => shiftMonth(current, 1))}
          canGoNext={canGoToNextMonth(month, now)}
        />

        {overview.lines.length === 0 ? (
          <EmptyState
            icon="pie-chart-outline"
            title="No budgets yet"
            message="Set a monthly limit for a category to see how much you have left to spend."
          />
        ) : (
          <>
            <BudgetOverviewCard overview={overview} />
            <View style={styles.list}>
              {overview.lines.map((line) => (
                <BudgetCard
                  key={line.budget.id}
                  line={line}
                  onPress={() => openEditor(line.budget)}
                />
              ))}
            </View>
          </>
        )}

        {available.length > 0 && <AddButton label="Add budget" onPress={() => openEditor()} />}
      </ScrollView>

      {editor && (
        <BudgetFormSheet
          key={editorKey}
          visible
          budget={editor.budget}
          category={categoryOf(editor.budget)}
          availableCategories={available}
          onClose={() => setEditor(null)}
          // Changes finish on the Dashboard; adding stays here so more can be added.
          onSaved={(mode) =>
            mode === "updated" ? goHome("Budget updated") : showToast("Budget added")
          }
          onDelete={confirmDelete}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  list: {
    gap: Spacing.sm,
  },
});
