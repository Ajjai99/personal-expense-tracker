import { Colors } from "@/theme";
import type { Account, Category, IconName, Transaction } from "@/types/finance";
import { formatTime } from "@/utils/date";
import { formatMoney } from "@/utils/format";

/** How a transaction's amount should be coloured. */
export type AmountTone = "income" | "expense" | "neutral";

/** Everything a list row needs to render one transaction. */
export interface TransactionDisplay {
  icon: IconName;
  /** Accent for the icon tile. */
  color: string;
  /** e.g. "Dining · 10:24 AM" or "Everyday → Savings · 9:00 AM". */
  subtitle: string;
  /** Signed for income/expense ("+₹500", "-₹450"); unsigned for transfers. */
  amountText: string;
  tone: AmountTone;
}

export interface TransactionLookups {
  category?: Category;
  account?: Account;
  toAccount?: Account;
}

/**
 * Turns a transaction plus its related category/accounts into display-ready
 * values. Pure, so it is unit tested instead of being buried in the row UI.
 */
export function describeTransaction(
  transaction: Transaction,
  { category, account, toAccount }: TransactionLookups,
): TransactionDisplay {
  const time = formatTime(new Date(transaction.date));
  const amount = formatMoney(transaction.amount);

  if (transaction.type === "transfer") {
    return {
      icon: "swap-horizontal",
      color: Colors.primaryLight,
      subtitle: `${account?.name ?? "Unknown"} → ${toAccount?.name ?? "Unknown"} · ${time}`,
      amountText: amount,
      tone: "neutral",
    };
  }

  const isIncome = transaction.type === "income";
  return {
    icon: category?.icon ?? "pricetag-outline",
    color: category?.color ?? Colors.lavender,
    subtitle: `${category?.name ?? "Uncategorised"} · ${time}`,
    amountText: `${isIncome ? "+" : "-"}${amount}`,
    tone: isIncome ? "income" : "expense",
  };
}
