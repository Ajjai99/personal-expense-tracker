import { CATEGORY_ICON_NAMES } from "@/components/ui/category-icon";
import { Colors } from "@/theme";
import type { Account, Category, CategoryIconName, Transaction } from "@/types/finance";

/*
 * Pure rules for the Manage Accounts / Manage Categories screens.
 * Limits match the backend (backend/app/schemas/finance.py).
 */

export const NAME_MAX_LENGTH = 50;

/** Icons offered when creating or editing a category. */
export const CATEGORY_ICONS: CategoryIconName[] = CATEGORY_ICON_NAMES;

/** Colours offered for categories, all readable on the dark background. */
export const CATEGORY_COLORS: string[] = [
  Colors.purple, Colors.teal, Colors.indigo, Colors.blue, Colors.rose,
  Colors.orange, Colors.yellow, Colors.success, Colors.danger, Colors.lavender,
  "#F472B6", "#94A3B8",
];

// --- Usage --------------------------------------------------------------------

/** How many transactions use this category. */
export function countCategoryUsage(transactions: Transaction[], categoryId: string): number {
  return transactions.filter((tx) => tx.categoryId === categoryId).length;
}

/** How many transactions were paid from this account. */
export function countAccountUsage(transactions: Transaction[], accountId: string): number {
  return transactions.filter((tx) => tx.accountId === accountId).length;
}

/** Categories that can take over a deleted category's transactions (any other category). */
export function categoryMoveTargets(categories: Category[], deleting: Category): Category[] {
  return categories.filter((c) => c.id !== deleting.id);
}

/** Accounts that can take over a deleted account's transactions (any other account). */
export function accountMoveTargets(accounts: Account[], deleting: Account): Account[] {
  return accounts.filter((a) => a.id !== deleting.id);
}

/** "1 transaction" / "3 transactions". */
export function describeUsage(count: number): string {
  return `${count} transaction${count === 1 ? "" : "s"}`;
}

// --- Form validation ------------------------------------------------------------

/** Returns a user-facing problem with the name, or null when it's fine. */
export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Please enter a name.";
  if (trimmed.length > NAME_MAX_LENGTH) return `Names can be at most ${NAME_MAX_LENGTH} characters.`;
  return null;
}

/** The last 4 digits are optional, but must be exactly 4 digits when given. */
export function validateMask(mask: string): string | null {
  const trimmed = mask.trim();
  if (trimmed && !/^\d{4}$/.test(trimmed)) return "Last 4 digits must be exactly 4 numbers.";
  return null;
}
