import { FALLBACK_CATEGORY_ICON } from "@/components/ui/category-icon";
import { Colors } from "@/theme";
import type { Category, CategoryIconName, Transaction } from "@/types/finance";
import { formatRelativeDay, formatTime } from "@/utils/date";
import { formatMoney } from "@/utils/format";

/** Everything a list row needs to render one transaction. */
export interface TransactionDisplay {
  icon: CategoryIconName;
  /** Accent for the icon tile. */
  color: string;
  /** e.g. "Dining · 10:24 AM". */
  subtitle: string;
  /** e.g. "₹450". Every transaction is an expense, so no sign is shown. */
  amountText: string;
}

export interface TransactionLookups {
  category?: Category;
}

/**
 * Turns a transaction plus its category into display-ready values. The
 * subtitle ends with the time, or with the day when `showDate` is set.
 * Pure, so it is unit tested instead of being buried in the row UI.
 */
export function describeTransaction(
  transaction: Transaction,
  { category }: TransactionLookups,
  { showDate = false, now = new Date() }: { showDate?: boolean; now?: Date } = {},
): TransactionDisplay {
  const date = new Date(transaction.date);
  const when = showDate ? formatRelativeDay(date, now) : formatTime(date);
  return {
    icon: category?.icon ?? FALLBACK_CATEGORY_ICON,
    color: category?.color ?? Colors.lavender,
    subtitle: `${category?.name ?? "Uncategorised"} · ${when}`,
    amountText: formatMoney(transaction.amount),
  };
}
