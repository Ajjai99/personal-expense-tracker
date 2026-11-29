import type {
  Account,
  Budget,
  Category,
  NewTransaction,
  Transaction,
} from "@/types/finance";

import { api } from "./api-client";

/**
 * Calls to the finance endpoints. The backend's JSON already uses the app's
 * field names (camelCase, paise, ISO dates); the only difference is that it
 * sends `null` for empty optional fields where the app's types use `undefined`.
 */

/** Largest page the API allows. */
const PAGE_SIZE = 1000;

// --- Mapping between API JSON and app types --------------------------------

type Nullable<T> = { [K in keyof T]: undefined extends T[K] ? T[K] | null : T[K] };

export type ApiTransaction = Nullable<Transaction>;
export type ApiAccount = Nullable<Account>;

/** Turns every `null` value into `undefined` (shallow). */
function nullsToUndefined<T extends object>(value: T): { [K in keyof T]: Exclude<T[K], null> } {
  return Object.fromEntries(
    Object.entries(value).map(([key, field]) => [key, field ?? undefined]),
  ) as { [K in keyof T]: Exclude<T[K], null> };
}

/**
 * Normalises an API timestamp to JavaScript's own ISO format.
 * The server may send microseconds ("…24.552000Z"); some JS engines only parse
 * up to milliseconds, and mixed formats would break string-based sorting.
 */
export function normalizeTimestamp(value: string): string {
  return new Date(value.replace(/(\.\d{3})\d+/, "$1")).toISOString();
}

export function fromApiTransaction(transaction: ApiTransaction): Transaction {
  const result = nullsToUndefined(transaction) as Transaction;
  return { ...result, date: normalizeTimestamp(result.date) };
}

export function fromApiAccount(account: ApiAccount): Account {
  return nullsToUndefined(account) as Account;
}

// --- Reference data -----------------------------------------------------------

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/categories");
  return data;
}

export async function fetchAccounts(): Promise<Account[]> {
  const { data } = await api.get<ApiAccount[]>("/accounts");
  return data.map(fromApiAccount);
}

export async function fetchBudgets(): Promise<Budget[]> {
  const { data } = await api.get<Budget[]>("/budgets");
  return data;
}

// --- Transactions -------------------------------------------------------------

interface TransactionPage {
  items: ApiTransaction[];
  nextOffset: number | null;
}

/** Loads every transaction, newest first, following the API's pages. */
export async function fetchAllTransactions(): Promise<Transaction[]> {
  const all: Transaction[] = [];
  let offset: number | null = 0;

  while (offset !== null) {
    const { data }: { data: TransactionPage } = await api.get<TransactionPage>("/transactions", {
      params: { limit: PAGE_SIZE, offset },
    });
    all.push(...data.items.map(fromApiTransaction));
    offset = data.nextOffset;
  }
  return all;
}

export async function createTransaction(input: NewTransaction): Promise<Transaction> {
  const { data } = await api.post<ApiTransaction>("/transactions", input);
  return fromApiTransaction(data);
}

/**
 * Partial update. To clear an optional field (e.g. the category when turning an
 * expense into a transfer), pass `null` explicitly; `undefined` fields are not sent.
 */
export async function updateTransaction(
  id: string,
  changes: Partial<Nullable<NewTransaction>>,
): Promise<Transaction> {
  const { data } = await api.patch<ApiTransaction>(`/transactions/${id}`, changes);
  return fromApiTransaction(data);
}

export async function deleteTransaction(id: string): Promise<void> {
  await api.delete(`/transactions/${id}`);
}
