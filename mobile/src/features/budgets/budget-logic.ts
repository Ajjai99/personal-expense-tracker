import { isInRange, type DateRange } from "@/store/selectors";
import type { Budget, Category, Paise, Transaction } from "@/types/finance";
import { addMonths, endOfDay, startOfMonth } from "@/utils/date";
import { paiseToInput, parseRupeesInput } from "@/utils/rupee-input";

/*
 * Pure rules for the Budget Status screen. Budgets are monthly spending
 * limits per expense category; "spent" counts that category's expenses in
 * the chosen calendar month.
 */

/** From this share of the limit a budget is shown as a warning (amber). */
export const WARNING_THRESHOLD = 0.8;

const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type BudgetHealth = "ok" | "warning" | "over";

export interface BudgetLine {
  budget: Budget;
  category?: Category;
  spent: Paise;
  /** limit − spent; negative when over budget. */
  remaining: Paise;
  /** spent / limit, e.g. 0.42 (can exceed 1). */
  ratio: number;
  health: BudgetHealth;
}

export interface MonthWindow extends DateRange {
  isCurrentMonth: boolean;
  /** Days left including today (current month only; 0 for past months). */
  daysLeft: number;
  /** "November 2026" */
  label: string;
}

export interface BudgetOverview {
  month: MonthWindow;
  lines: BudgetLine[];
  totalLimit: Paise;
  totalSpent: Paise;
  totalRemaining: Paise;
  /** How much can still be spent per day this month without going over; null otherwise. */
  safePerDay: Paise | null;
}

/** Calendar month containing `month`; the current month ends today. */
export function getMonthWindow(month: Date, now: Date): MonthWindow {
  const start = startOfMonth(month);
  const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0);
  const isCurrentMonth = start.getTime() === startOfMonth(now).getTime();
  const daysLeft = isCurrentMonth ? lastDay.getDate() - now.getDate() + 1 : 0;

  return {
    start,
    end: isCurrentMonth ? endOfDay(now) : endOfDay(lastDay),
    isCurrentMonth,
    daysLeft,
    label: `${MONTHS_LONG[start.getMonth()]} ${start.getFullYear()}`,
  };
}

/** ok below 80% of the limit, warning from 80% up to the limit, over once exceeded. */
export function budgetHealth(spent: Paise, limit: Paise): BudgetHealth {
  if (spent > limit) return "over";
  if (spent >= limit * WARNING_THRESHOLD) return "warning";
  return "ok";
}

/** Spending against every budget for one month, worst first so problems are on top. */
export function buildBudgetOverview(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  month: Date,
  now: Date,
): BudgetOverview {
  const window = getMonthWindow(month, now);
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const spentByCategory = new Map<string, Paise>();
  for (const tx of transactions) {
    if (tx.type !== "expense" || !tx.categoryId || !isInRange(tx, window)) continue;
    spentByCategory.set(tx.categoryId, (spentByCategory.get(tx.categoryId) ?? 0) + tx.amount);
  }

  const lines = budgets
    .map((budget): BudgetLine => {
      const spent = spentByCategory.get(budget.categoryId) ?? 0;
      return {
        budget,
        category: categoryById.get(budget.categoryId),
        spent,
        remaining: budget.limit - spent,
        ratio: budget.limit > 0 ? spent / budget.limit : 0,
        health: budgetHealth(spent, budget.limit),
      };
    })
    .sort((a, b) => b.ratio - a.ratio);

  const totalLimit = lines.reduce((sum, line) => sum + line.budget.limit, 0);
  const totalSpent = lines.reduce((sum, line) => sum + line.spent, 0);
  const totalRemaining = totalLimit - totalSpent;

  // Only meaningful for the month in progress, and only while money is left.
  const safePerDay =
    window.isCurrentMonth && window.daysLeft > 0 && totalRemaining > 0
      ? Math.floor(totalRemaining / window.daysLeft)
      : null;

  return { month: window, lines, totalLimit, totalSpent, totalRemaining, safePerDay };
}

/** Expense categories that don't have a budget yet (offered when adding one). */
export function categoriesWithoutBudget(categories: Category[], budgets: Budget[]): Category[] {
  const budgeted = new Set(budgets.map((b) => b.categoryId));
  return categories.filter((c) => c.kind === "expense" && !budgeted.has(c.id));
}

/** Previous/next month helpers for the month switcher; the future is not allowed. */
export function shiftMonth(month: Date, delta: number): Date {
  return addMonths(startOfMonth(month), delta);
}

export function canGoToNextMonth(month: Date, now: Date): boolean {
  return startOfMonth(month).getTime() < startOfMonth(now).getTime();
}

/** Parses a typed monthly limit into paise, or returns an error for the form. */
export function parseLimitInput(text: string): { paise: Paise } | { error: string } {
  return parseRupeesInput(text, "Please enter a monthly limit.");
}

/** Shows a stored limit in the input without trailing ".00", e.g. 2000000 → "20000". */
export const limitToInput = paiseToInput;
