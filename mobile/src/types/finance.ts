import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

import type { CategoryIconName } from "@/components/ui/category-icon";

/**
 * Money is always stored as an integer number of paise (₹1 = 100 paise)
 * to avoid floating-point rounding errors. Convert only when displaying.
 */
export type Paise = number;

/** ISO-8601 timestamp, e.g. "2026-11-28T10:24:00.000Z". */
export type ISODateString = string;

/** An Ionicons glyph, used for buttons and other UI chrome. */
export type IconName = ComponentProps<typeof Ionicons>["name"];

export type { CategoryIconName };

export interface Category {
  id: string;
  name: string;
  /** Drawn by `CategoryIcon` in Phosphor duotone. */
  icon: CategoryIconName;
  color: string;
}

export interface Account {
  id: string;
  name: string;
  /** Last 4 digits shown in the UI, e.g. "4021". */
  mask?: string;
}

/** An expense. The app tracks spending only: there is no income or transfer. */
export interface Transaction {
  id: string;
  /** Always positive. */
  amount: Paise;
  categoryId: string;
  accountId: string;
  merchant: string;
  note?: string;
  date: ISODateString;
  isRecurring: boolean;
}

export type NewTransaction = Omit<Transaction, "id">;

export interface Budget {
  id: string;
  categoryId: string;
  /** Monthly spending limit. */
  limit: Paise;
}
