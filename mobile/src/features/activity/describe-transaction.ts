import { Colors } from "@/theme";
import type { Category, IconName, Transaction } from "@/types/finance";
import { formatTime } from "@/utils/date";
import { formatMoney } from "@/utils/format";

/** Everything a list row needs to render one transaction. */
export interface TransactionDisplay {
  icon: IconName;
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
 * Turns a transaction plus its category into display-ready values.
 * Pure, so it is unit tested instead of being buried in the row UI.
 */
export function describeTransaction(
  transaction: Transaction,
  { category }: TransactionLookups,
): TransactionDisplay {
  const time = formatTime(new Date(transaction.date));
  return {
    icon: category?.icon ?? "pricetag-outline",
    color: category?.color ?? Colors.lavender,
    subtitle: `${category?.name ?? "Uncategorised"} · ${time}`,
    amountText: formatMoney(transaction.amount),
  };
}
