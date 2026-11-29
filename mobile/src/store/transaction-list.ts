import type { Category, Paise, Transaction } from "@/types/finance";
import { formatRelativeDay, startOfDay } from "@/utils/date";
import { paiseToRupees } from "@/utils/money";

/** Pure helpers for transaction lists (Activity screen, future recent-activity widgets). */

export type TransactionFilter = "all" | "expense" | "income" | "recurring";

export function matchesFilter(transaction: Transaction, filter: TransactionFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "expense":
      return transaction.type === "expense";
    case "income":
      return transaction.type === "income";
    case "recurring":
      return transaction.isRecurring;
  }
}

/**
 * Case-insensitive search over merchant, note and category name. Numeric
 * queries also match amounts, so "450" finds ₹450 and ₹1,450.
 */
export function matchesSearch(
  transaction: Transaction,
  query: string,
  categoryName: string | undefined,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;

  const haystack = [transaction.merchant, transaction.note, categoryName]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (haystack.includes(needle)) return true;

  const digits = needle.replace(/[₹,\s]/g, "");
  if (digits && /^\d+(\.\d+)?$/.test(digits)) {
    return String(paiseToRupees(transaction.amount)).includes(digits);
  }
  return false;
}

export function filterTransactions(
  transactions: Transaction[],
  categories: Category[],
  options: { query: string; filter: TransactionFilter },
): Transaction[] {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  return transactions.filter(
    (tx) =>
      matchesFilter(tx, options.filter) &&
      matchesSearch(tx, options.query, tx.categoryId && categoryNames.get(tx.categoryId)),
  );
}

/** Signed effect on the user's money: income positive, expense negative, transfer zero. */
export function signedAmount(transaction: Transaction): Paise {
  if (transaction.type === "income") return transaction.amount;
  if (transaction.type === "expense") return -transaction.amount;
  return 0;
}

export interface DaySection {
  /** Start-of-day timestamp, unique per section. */
  key: string;
  title: string;
  /** Net of the day's income and expenses (transfers excluded). */
  total: Paise;
  data: Transaction[];
}

/** Groups newest-first transactions into per-day sections, preserving order. */
export function groupByDay(transactions: Transaction[], now: Date): DaySection[] {
  const sections: DaySection[] = [];
  let current: DaySection | undefined;

  for (const tx of transactions) {
    const day = startOfDay(new Date(tx.date));
    const key = String(day.getTime());

    if (!current || current.key !== key) {
      current = { key, title: formatRelativeDay(day, now), total: 0, data: [] };
      sections.push(current);
    }

    current.data.push(tx);
    current.total += signedAmount(tx);
  }

  return sections;
}
