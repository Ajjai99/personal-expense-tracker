import type {
  Account,
  Category,
  NewTransaction,
  Transaction,
  TransactionType,
} from "@/types/finance";
import { addDays, formatFullDate, isSameDay, startOfDay } from "@/utils/date";
import { paiseToInput } from "@/utils/rupee-input";

import { amountInputToPaise, applyKey, type KeypadKey } from "./amount-input";

/*
 * State and rules for the Add / Edit Transaction form, kept free of React so
 * every rule can be unit tested. The screen uses `transactionFormReducer` via
 * `useReducer` and calls `buildNewTransaction` on submit.
 */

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
  /** The chosen day (local midnight). Never in the future. */
  date: Date;
  note: string;
  /** Marks a regular payment (rent, salary, subscriptions). A label only. */
  isRecurring: boolean;
}

export type TransactionFormAction =
  | { type: "setType"; value: TransactionType; categories: Category[] }
  | { type: "pressKey"; key: KeypadKey }
  | { type: "clearAmount" }
  | { type: "selectCategory"; categoryId: string }
  | { type: "setAccount"; accountId: string }
  | { type: "setToAccount"; accountId: string }
  | { type: "setDate"; date: Date }
  | { type: "setNote"; note: string }
  | { type: "toggleRecurring" };

/** Empty form for a new transaction: expense, today, first account → second. */
export function createInitialFormState(accounts: Account[], today: Date): TransactionFormState {
  return {
    type: "expense",
    amount: "",
    categoryId: undefined,
    accountId: accounts[0]?.id ?? "",
    toAccountId: accounts[1]?.id ?? accounts[0]?.id ?? "",
    date: startOfDay(today),
    note: "",
    isRecurring: false,
  };
}

/**
 * Pre-fills the form from an existing transaction (Edit). The app stores the
 * note as the transaction's title (merchant) when one was typed, so the Note
 * field shows the title unless it's just the automatic one (category name or
 * "Transfer to …").
 */
export function formStateFromTransaction(
  transaction: Transaction,
  accounts: Account[],
  categories: Category[],
): TransactionFormState {
  const category = categories.find((c) => c.id === transaction.categoryId);
  const isAutomaticTitle =
    transaction.type === "transfer"
      ? transaction.merchant.startsWith("Transfer to ")
      : transaction.merchant === category?.name;

  return {
    type: transaction.type,
    amount: paiseToInput(transaction.amount),
    categoryId: transaction.categoryId,
    accountId: transaction.accountId,
    toAccountId:
      transaction.toAccountId ??
      accounts.find((a) => a.id !== transaction.accountId)?.id ??
      transaction.accountId,
    date: startOfDay(new Date(transaction.date)),
    note: transaction.note ?? (isAutomaticTitle ? "" : transaction.merchant),
    isRecurring: transaction.isRecurring,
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
    case "setDate":
      return { ...state, date: startOfDay(action.date) };
    case "setNote":
      return { ...state, note: action.note };
    case "toggleRecurring":
      return { ...state, isRecurring: !state.isRecurring };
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
 * The timestamp to store for the chosen day.
 * - Editing without changing the day keeps the original timestamp exactly.
 * - Otherwise the chosen day gets a time of day (the original one when
 *   editing, the current one when adding), so entries sort sensibly.
 */
export function resolveTransactionDate(day: Date, now: Date, original?: Date): Date {
  if (original && isSameDay(original, day)) return new Date(original);
  const timeSource = original ?? now;
  const date = startOfDay(day);
  date.setHours(
    timeSource.getHours(),
    timeSource.getMinutes(),
    timeSource.getSeconds(),
    timeSource.getMilliseconds(),
  );
  return date;
}

/**
 * Converts a valid form into the transaction to store.
 *
 * The design has no merchant field, so the title is: the note if given,
 * otherwise the category name; transfers are titled "Transfer to <account>".
 * Pass `originalDate` when editing. Call only when `canSubmitTransaction` is true.
 */
export function buildNewTransaction(
  state: TransactionFormState,
  context: { categories: Category[]; accounts: Account[]; now: Date; originalDate?: Date },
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
    date: resolveTransactionDate(state.date, context.now, context.originalDate).toISOString(),
    isRecurring: state.isRecurring,
  };
}

/**
 * The PATCH body for saving an edit: every field, with `null` for empty
 * optional ones so that, e.g., turning a transfer into an expense clears its
 * destination account on the server.
 */
export function toUpdatePayload(transaction: NewTransaction) {
  return {
    ...transaction,
    categoryId: transaction.categoryId ?? null,
    toAccountId: transaction.toAccountId ?? null,
    note: transaction.note ?? null,
  };
}

/** "Everyday ··4021", or just the name when there is no card number. */
export function formatAccountLabel(account: Account | undefined): string {
  if (!account) return "";
  return account.mask ? `${account.name} ··${account.mask}` : account.name;
}

/** "Today, 30 Nov 2026", "Yesterday, 29 Nov 2026" or "28 Nov 2026". */
export function formatSelectedDate(date: Date, today: Date): string {
  if (isSameDay(date, today)) return `Today, ${formatFullDate(date)}`;
  if (isSameDay(date, addDays(today, -1))) return `Yesterday, ${formatFullDate(date)}`;
  return formatFullDate(date);
}
