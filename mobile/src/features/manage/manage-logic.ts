import { Colors } from "@/theme";
import type { Account, Category, IconName, Transaction } from "@/types/finance";

/*
 * Pure rules for the Manage Accounts / Manage Categories screens.
 * Limits match the backend (backend/app/schemas/finance.py).
 */

export const NAME_MAX_LENGTH = 50;

/** Icons offered when creating or editing a category. */
export const CATEGORY_ICONS: IconName[] = [
  "restaurant-outline", "cafe-outline", "cart-outline", "basket-outline",
  "bus-outline", "car-outline", "airplane-outline", "bag-handle-outline",
  "shirt-outline", "home-outline", "flash-outline", "water-outline",
  "wifi-outline", "phone-portrait-outline", "heart-outline", "medkit-outline",
  "fitness-outline", "film-outline", "game-controller-outline", "musical-notes-outline",
  "book-outline", "school-outline", "gift-outline", "paw-outline",
  "briefcase-outline", "laptop-outline", "trending-up-outline", "cash-outline",
  "card-outline", "business-outline", "pricetag-outline", "add-circle-outline",
];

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

/** How many transactions use this account, as source or as transfer destination. */
export function countAccountUsage(transactions: Transaction[], accountId: string): number {
  return transactions.filter((tx) => tx.accountId === accountId || tx.toAccountId === accountId)
    .length;
}

/** Categories that can take over a deleted category's transactions (same kind, not itself). */
export function categoryMoveTargets(categories: Category[], deleting: Category): Category[] {
  return categories.filter((c) => c.kind === deleting.kind && c.id !== deleting.id);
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
