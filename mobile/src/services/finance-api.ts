import type {
  Account,
  Budget,
  Category,
  NewTransaction,
  Paise,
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

// --- Categories ---------------------------------------------------------------

export type CategoryInput = Omit<Category, "id">;
/** Kind can't change after creation (existing transactions depend on it). */
export type CategoryChanges = Partial<Omit<CategoryInput, "kind">>;

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/categories");
  return data;
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const { data } = await api.post<Category>("/categories", input);
  return data;
}

export async function updateCategory(id: string, changes: CategoryChanges): Promise<Category> {
  const { data } = await api.patch<Category>(`/categories/${id}`, changes);
  return data;
}

/** `moveToId` is required when transactions still use the category. */
export async function deleteCategory(id: string, moveToId?: string): Promise<void> {
  await api.delete(`/categories/${id}`, { params: moveToId ? { moveTo: moveToId } : undefined });
}

// --- Accounts -----------------------------------------------------------------

export interface AccountInput {
  name: string;
  /** Last 4 digits; `null` removes them on update. */
  mask?: string | null;
}

export async function fetchAccounts(): Promise<Account[]> {
  const { data } = await api.get<ApiAccount[]>("/accounts");
  return data.map(fromApiAccount);
}

export async function createAccount(input: AccountInput): Promise<Account> {
  const { data } = await api.post<ApiAccount>("/accounts", input);
  return fromApiAccount(data);
}

export async function updateAccount(id: string, changes: AccountInput): Promise<Account> {
  const { data } = await api.patch<ApiAccount>(`/accounts/${id}`, changes);
  return fromApiAccount(data);
}

/** `moveToId` is required when transactions still use the account. */
export async function deleteAccount(id: string, moveToId?: string): Promise<void> {
  await api.delete(`/accounts/${id}`, { params: moveToId ? { moveTo: moveToId } : undefined });
}

// --- Budgets ------------------------------------------------------------------

export async function fetchBudgets(): Promise<Budget[]> {
  const { data } = await api.get<Budget[]>("/budgets");
  return data;
}

/** One budget per expense category; `limit` is the monthly limit in paise. */
export async function createBudget(categoryId: string, limit: Paise): Promise<Budget> {
  const { data } = await api.post<Budget>("/budgets", { categoryId, limit });
  return data;
}

export async function updateBudget(id: string, limit: Paise): Promise<Budget> {
  const { data } = await api.put<Budget>(`/budgets/${id}`, { limit });
  return data;
}

export async function deleteBudget(id: string): Promise<void> {
  await api.delete(`/budgets/${id}`);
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
