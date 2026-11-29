import type {
  Account,
  Category,
  NewTransaction,
  TransactionType,
} from "@/types/finance";
import { addDays, formatFullDate, formatRelativeDay } from "@/utils/date";

import { amountInputToPaise, applyKey, type KeypadKey } from "./amount-input";

/*
 * State and rules for the Add Transaction form, kept free of React so every
 * rule can be unit tested. The screen uses `transactionFormReducer` via
 * `useReducer` and calls `buildNewTransaction` on submit.
 */

/** How many past days the date picker offers (today included). */
export const DATE_CHOICES = 7;
export const NOTE_MAX_LENGTH = 80;

export interface TransactionFormState {
  type: TransactionType;
  /** Raw keypad input, e.g. "1250.5" (see amount-input.ts). */
  amount: string;
  categoryId?: string;
  /** Source account ("From" for transfers). */
  accountId: string;
  /** Destination account, only used for transfers. */
  toAccountId: string;
  /** 0 = today, 1 = yesterday, … up to DATE_CHOICES - 1. */
  daysAgo: number;
  note: string;
}

export type TransactionFormAction =
  | { type: "setType"; value: TransactionType; categories: Category[] }
  | { type: "pressKey"; key: KeypadKey }
  | { type: "clearAmount" }
  | { type: "selectCategory"; categoryId: string }
  | { type: "setAccount"; accountId: string }
  | { type: "setToAccount"; accountId: string }
  | { type: "setDaysAgo"; daysAgo: number }
  | { type: "setNote"; note: string };

/** Empty form: expense, first account as source, second as transfer target. */
export function createInitialFormState(accounts: Account[]): TransactionFormState {
  return {
    type: "expense",
    amount: "",
    categoryId: undefined,
    accountId: accounts[0]?.id ?? "",
    toAccountId: accounts[1]?.id ?? accounts[0]?.id ?? "",
    daysAgo: 0,
    note: "",
  };
}

export function transactionFormReducer(
  state: TransactionFormState,
  action: TransactionFormAction,
): TransactionFormState {
  switch (action.type) {
    case "setType": {
      // Expense and income use different categories; drop a choice that no longer fits.
      const stillValid = action.categories.some(
        (category) => category.id === state.categoryId && category.kind === action.value,
      );
      return {
        ...state,
        type: action.value,
        categoryId: stillValid ? state.categoryId : undefined,
      };
    }
    case "pressKey":
      return { ...state, amount: applyKey(state.amount, action.key) };
    case "clearAmount":
      return { ...state, amount: "" };
    case "selectCategory":
      return { ...state, categoryId: action.categoryId };
    case "setAccount":
      // Picking the current destination as source swaps them, so they never match.
      return action.accountId === state.toAccountId
        ? { ...state, accountId: action.accountId, toAccountId: state.accountId }
        : { ...state, accountId: action.accountId };
    case "setToAccount":
      return { ...state, toAccountId: action.accountId };
    case "setDaysAgo":
      return { ...state, daysAgo: action.daysAgo };
    case "setNote":
      return { ...state, note: action.note };
  }
}

/** Categories offered for the current type (none for transfers). */
export function categoriesForType(categories: Category[], type: TransactionType): Category[] {
  return categories.filter((category) => category.kind === type);
}

/** True when the form holds everything needed to save. */
export function canSubmitTransaction(
  state: TransactionFormState,
  categories: Category[],
  accounts: Account[],
): boolean {
  if (amountInputToPaise(state.amount) <= 0) return false;
  if (!accounts.some((account) => account.id === state.accountId)) return false;

  if (state.type === "transfer") {
    return (
      state.toAccountId !== state.accountId &&
      accounts.some((account) => account.id === state.toAccountId)
    );
  }

  return categories.some(
    (category) => category.id === state.categoryId && category.kind === state.type,
  );
}

/**
 * The selected day at the current time of day, so a new entry sorts
 * sensibly among others on the same day.
 */
export function resolveTransactionDate(today: Date, daysAgo: number, now: Date): Date {
  const date = addDays(today, -daysAgo);
  date.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
  return date;
}

/**
 * Converts a valid form into the transaction to store.
 *
 * The design has no merchant field, so the title is: the note if given,
 * otherwise the category name; transfers are titled "Transfer to <account>".
 * Call only when `canSubmitTransaction` is true.
 */
export function buildNewTransaction(
  state: TransactionFormState,
  context: { categories: Category[]; accounts: Account[]; today: Date; now: Date },
): NewTransaction {
  const isTransfer = state.type === "transfer";
  const note = state.note.trim();
  const category = context.categories.find((c) => c.id === state.categoryId);
  const toAccount = context.accounts.find((a) => a.id === state.toAccountId);

  const merchant = isTransfer
    ? `Transfer to ${toAccount?.name ?? "account"}`
    : note || category?.name || "Transaction";

  return {
    type: state.type,
    amount: amountInputToPaise(state.amount),
    categoryId: isTransfer ? undefined : state.categoryId,
    accountId: state.accountId,
    toAccountId: isTransfer ? state.toAccountId : undefined,
    merchant,
    // Don't store the note twice when it already became the title.
    note: note && note !== merchant ? note : undefined,
    date: resolveTransactionDate(context.today, state.daysAgo, context.now).toISOString(),
    isRecurring: false,
  };
}

/** "Everyday ··4021", or just the name when there is no card number. */
export function formatAccountLabel(account: Account | undefined): string {
  if (!account) return "";
  return account.mask ? `${account.name} ··${account.mask}` : account.name;
}

/** "Today, 29 Nov 2026" for today, otherwise "28 Nov 2026". */
export function formatSelectedDate(today: Date, daysAgo: number): string {
  const day = addDays(today, -daysAgo);
  return daysAgo === 0 ? `Today, ${formatFullDate(day)}` : formatFullDate(day);
}

/** Choices for the date picker: Today, Yesterday, then weekday names. */
export function buildDateOptions(today: Date, count = DATE_CHOICES) {
  return Array.from({ length: count }, (_, daysAgo) => {
    const day = addDays(today, -daysAgo);
    return {
      value: String(daysAgo),
      label: formatRelativeDay(day, today),
      description: formatFullDate(day),
    };
  });
}
