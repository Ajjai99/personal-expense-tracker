import type { Budget, Category, CategoryIconName, Paise } from "@/types/finance";
import { paiseToInput } from "@/utils/rupee-input";

/*
 * Pure rules for the welcome setup shown once after registering:
 * 1. monthly spending limit, 2. category budgets suggested from it.
 */

/**
 * Share of the monthly spending limit suggested as a budget per category (by
 * name). Leaves 5% unassigned for everything else. Users can change or untick
 * every suggestion.
 */
export const BUDGET_SHARE_BY_CATEGORY: Record<string, number> = {
  Housing: 0.4,
  Groceries: 0.15,
  Dining: 0.1,
  Shopping: 0.1,
  Transport: 0.08,
  Entertainment: 0.07,
  Health: 0.05,
};

/** Suggestions are rounded to a friendly ₹100. */
const ROUND_TO_PAISE = 100 * 100;

export interface BudgetSuggestion {
  categoryId: string;
  name: string;
  icon: CategoryIconName;
  color: string;
  /** Share of the monthly limit used for the suggestion, if any (e.g. 0.1 = 10%). */
  share: number | null;
  /** Editable limit in rupees as typed ("5000"); empty when there's no suggestion. */
  limitText: string;
  selected: boolean;
  /** True once the user ticked/unticked or typed in this row; their choice then wins. */
  edited: boolean;
}

/** Rounds an amount to the nearest ₹100 (but never below ₹100). */
export function roundSuggestion(paise: Paise): Paise {
  return Math.max(ROUND_TO_PAISE, Math.round(paise / ROUND_TO_PAISE) * ROUND_TO_PAISE);
}

/**
 * One row per category that has no budget yet. With a monthly limit, categories
 * in the guide come pre-filled and ticked; everything else starts empty and
 * unticked for the user to fill in.
 */
export function suggestBudgets(
  categories: Category[],
  existingBudgets: Budget[],
  monthlyLimit: Paise | null,
): BudgetSuggestion[] {
  const budgeted = new Set(existingBudgets.map((b) => b.categoryId));

  return categories
    .filter((c) => !budgeted.has(c.id))
    .map((category) => {
      const share = BUDGET_SHARE_BY_CATEGORY[category.name] ?? null;
      const suggested =
        monthlyLimit !== null && share !== null ? roundSuggestion(monthlyLimit * share) : null;
      return {
        categoryId: category.id,
        name: category.name,
        icon: category.icon,
        color: category.color,
        share,
        limitText: suggested !== null ? paiseToInput(suggested) : "",
        selected: suggested !== null,
        edited: false,
      };
    })
    // Suggested ones first, biggest share first, then the rest in their usual order.
    .sort((a, b) => (b.share ?? -1) - (a.share ?? -1));
}

/**
 * Combines fresh suggestions (e.g. after the user went back and changed their
 * monthly limit) with the rows they already worked on: rows the user edited
 * keep their values; untouched rows take the new suggestion.
 */
export function mergeSuggestions(
  previous: BudgetSuggestion[],
  fresh: BudgetSuggestion[],
): BudgetSuggestion[] {
  const previousById = new Map(previous.map((row) => [row.categoryId, row]));
  return fresh.map((row) => {
    const earlier = previousById.get(row.categoryId);
    return earlier?.edited ? earlier : row;
  });
}
