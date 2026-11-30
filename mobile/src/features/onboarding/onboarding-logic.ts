import type { Budget, Category, IconName, Paise } from "@/types/finance";
import { paiseToInput } from "@/utils/rupee-input";

/*
 * Pure rules for the welcome setup shown once after registering:
 * 1. monthly income + payday, 2. suggested budgets, 3. this month's salary.
 */

/**
 * Share of monthly income suggested as a budget per category (by name), a
 * simple guide that leaves 30% unbudgeted for savings. Users can change or
 * untick every suggestion.
 */
export const BUDGET_SHARE_BY_CATEGORY: Record<string, number> = {
  Housing: 0.3,
  Groceries: 0.1,
  Dining: 0.08,
  Shopping: 0.07,
  Transport: 0.06,
  Entertainment: 0.05,
  Health: 0.04,
};

/** Suggestions are rounded to a friendly ₹100. */
const ROUND_TO_PAISE = 100 * 100;

export interface BudgetSuggestion {
  categoryId: string;
  name: string;
  icon: IconName;
  color: string;
  /** Share of income used for the suggestion, if any (e.g. 0.1 = 10%). */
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
 * One row per expense category that has no budget yet. With a known income,
 * categories in the guide come pre-filled and ticked; everything else starts
 * empty and unticked for the user to fill in.
 */
export function suggestBudgets(
  categories: Category[],
  existingBudgets: Budget[],
  monthlyIncome: Paise | null,
): BudgetSuggestion[] {
  const budgeted = new Set(existingBudgets.map((b) => b.categoryId));

  return categories
    .filter((c) => c.kind === "expense" && !budgeted.has(c.id))
    .map((category) => {
      const share = BUDGET_SHARE_BY_CATEGORY[category.name] ?? null;
      const suggested =
        monthlyIncome !== null && share !== null ? roundSuggestion(monthlyIncome * share) : null;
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
 * income) with the rows they already worked on: rows the user edited keep
 * their values; untouched rows take the new suggestion.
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

/** "1st", "2nd", "3rd", "11th", "21st"…; 31 reads as "Last day". */
export function paydayLabel(day: number): string {
  if (day === 31) return "Last day of the month";
  const mod100 = day % 100;
  const suffix =
    mod100 >= 11 && mod100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[day % 10] ?? "th");
  return `${day}${suffix} of the month`;
}

/**
 * When this month's salary arrives(d): the payday in the current month,
 * clamped to its length (31 → 30 Nov). Returns null if it's still ahead.
 */
export function salaryDateThisMonth(payday: number, now: Date): Date | null {
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const date = new Date(now.getFullYear(), now.getMonth(), Math.min(payday, lastDay), 9, 0);
  return date <= now ? date : null;
}
