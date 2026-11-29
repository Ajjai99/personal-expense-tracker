import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

/**
 * Money is always stored as an integer number of paise (₹1 = 100 paise)
 * to avoid floating-point rounding errors. Convert only when displaying.
 */
export type Paise = number;

/** ISO-8601 timestamp, e.g. "2026-11-28T10:24:00.000Z". */
export type ISODateString = string;

export type IconName = ComponentProps<typeof Ionicons>["name"];

export type TransactionType = "expense" | "income" | "transfer";

export interface Category {
  id: string;
  name: string;
  icon: IconName;
  color: string;
  /** Which transaction type this category is offered for. */
  kind: "expense" | "income";
}

export interface Account {
  id: string;
  name: string;
  /** Last 4 digits shown in the UI, e.g. "4021". */
  mask?: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Always positive; `type` decides whether it is money in or out. */
  amount: Paise;
  /** Required for expense and income, absent for transfers. */
  categoryId?: string;
  accountId: string;
  /** Destination account, only for transfers. */
  toAccountId?: string;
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
