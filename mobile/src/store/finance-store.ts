import { create } from "zustand";

import * as financeApi from "@/services/finance-api";
import { toApiError } from "@/services/api-error";
import type {
  Account,
  Budget,
  Category,
  NewTransaction,
  Transaction,
} from "@/types/finance";

/** "idle" until the first load starts; "ready" once data has arrived at least once. */
export type LoadStatus = "idle" | "loading" | "ready" | "error";

interface FinanceState {
  /** Sorted newest first. */
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  budgets: Budget[];

  status: LoadStatus;
  /** True only during a pull-to-refresh the user started (drives the spinner). */
  isRefreshing: boolean;
  /** User-facing message for the last failed load. */
  error: string | null;

  /**
   * Fetches everything for the signed-in user. Safe to call again to refresh.
   * Pass `{ pullToRefresh: true }` only when the user pulled down: other reloads
   * (e.g. after a delete) stay silent, because toggling the iOS refresh spinner
   * while its screen is hidden can leave it stuck on screen.
   */
  load: (options?: { pullToRefresh?: boolean }) => Promise<void>;
  /** Saves to the server first, then shows it. Throws `ApiError` on failure. */
  addTransaction: (input: NewTransaction) => Promise<Transaction>;
  /** Saves an edit to the server, then shows it. Throws `ApiError` on failure. */
  updateTransaction: (id: string, input: NewTransaction) => Promise<Transaction>;
  /** Removes immediately, restores it if the server refuses. Throws `ApiError`. */
  deleteTransaction: (id: string) => Promise<void>;
  /** Forgets all data (on logout), so the next user never sees it. */
  reset: () => void;

  // Categories and accounts. All throw `ApiError` (e.g. a duplicate name) for the UI to show.
  addCategory: (input: financeApi.CategoryInput) => Promise<Category>;
  editCategory: (id: string, changes: financeApi.CategoryChanges) => Promise<void>;
  /** If transactions use it, `moveToId` says where they go; data is then reloaded. */
  removeCategory: (id: string, moveToId?: string) => Promise<void>;
  addAccount: (input: financeApi.AccountInput) => Promise<Account>;
  editAccount: (id: string, changes: financeApi.AccountInput) => Promise<void>;
  removeAccount: (id: string, moveToId?: string) => Promise<void>;

  // Budgets (monthly limit per expense category). Throw `ApiError` on failure.
  addBudget: (categoryId: string, limit: number) => Promise<Budget>;
  editBudget: (id: string, limit: number) => Promise<void>;
  removeBudget: (id: string) => Promise<void>;
}

const EMPTY_DATA = {
  transactions: [] as Transaction[],
  categories: [] as Category[],
  accounts: [] as Account[],
  budgets: [] as Budget[],
  status: "idle" as LoadStatus,
  isRefreshing: false,
  error: null as string | null,
};

function sortNewestFirst(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => b.date.localeCompare(a.date));
}

/** The signed-in user's data, loaded from the backend. */
export const useFinanceStore = create<FinanceState>()((set, get) => ({
  ...EMPTY_DATA,

  load: async ({ pullToRefresh = false } = {}) => {
    const hasData = get().status === "ready";
    // First load: full-screen spinner. Later loads keep the data on screen and
    // show the pull-to-refresh spinner only if the user pulled.
    if (!hasData) set({ status: "loading", error: null });
    else set({ isRefreshing: pullToRefresh, error: null });

    try {
      const [categories, accounts, budgets, transactions] = await Promise.all([
        financeApi.fetchCategories(),
        financeApi.fetchAccounts(),
        financeApi.fetchBudgets(),
        financeApi.fetchAllTransactions(),
      ]);
      set({
        categories,
        accounts,
        budgets,
        transactions: sortNewestFirst(transactions),
        status: "ready",
        isRefreshing: false,
      });
    } catch (error) {
      set({
        // A failed refresh keeps the old data on screen.
        status: hasData ? "ready" : "error",
        isRefreshing: false,
        error: toApiError(error).message,
      });
    }
  },

  addTransaction: async (input) => {
    const created = await financeApi.createTransaction(input);
    set((state) => ({ transactions: sortNewestFirst([created, ...state.transactions]) }));
    return created;
  },

  updateTransaction: async (id, input) => {
    // Send every field, with null for empty optional ones (see toUpdatePayload).
    const updated = await financeApi.updateTransaction(id, {
      ...input,
      categoryId: input.categoryId ?? null,
      toAccountId: input.toAccountId ?? null,
      note: input.note ?? null,
    });
    set((state) => ({ transactions: sortNewestFirst(replaceById(state.transactions, updated)) }));
    return updated;
  },

  deleteTransaction: async (id) => {
    const previous = get().transactions;
    // Optimistic: the row disappears instantly...
    set({ transactions: previous.filter((tx) => tx.id !== id) });
    try {
      await financeApi.deleteTransaction(id);
    } catch (error) {
      // ...and comes back if the server says no.
      set({ transactions: previous });
      throw toApiError(error);
    }
  },

  reset: () => set(EMPTY_DATA),

  addCategory: async (input) => {
    const created = await financeApi.createCategory(input);
    set((state) => ({ categories: [...state.categories, created] }));
    return created;
  },

  editCategory: async (id, changes) => {
    const updated = await financeApi.updateCategory(id, changes);
    set((state) => ({ categories: replaceById(state.categories, updated) }));
  },

  removeCategory: async (id, moveToId) => {
    await financeApi.deleteCategory(id, moveToId);
    // Moving re-labels transactions and may delete a budget on the server:
    // reload everything rather than re-implementing those rules here.
    await get().load();
  },

  addAccount: async (input) => {
    const created = await financeApi.createAccount(input);
    set((state) => ({ accounts: [...state.accounts, created] }));
    return created;
  },

  editAccount: async (id, changes) => {
    const updated = await financeApi.updateAccount(id, changes);
    set((state) => ({ accounts: replaceById(state.accounts, updated) }));
  },

  removeAccount: async (id, moveToId) => {
    await financeApi.deleteAccount(id, moveToId);
    await get().load();
  },

  addBudget: async (categoryId, limit) => {
    const created = await financeApi.createBudget(categoryId, limit);
    set((state) => ({ budgets: [...state.budgets, created] }));
    return created;
  },

  editBudget: async (id, limit) => {
    const updated = await financeApi.updateBudget(id, limit);
    set((state) => ({ budgets: replaceById(state.budgets, updated) }));
  },

  removeBudget: async (id) => {
    await financeApi.deleteBudget(id);
    set((state) => ({ budgets: state.budgets.filter((budget) => budget.id !== id) }));
  },
}));

/** Returns a copy of `items` with the item that has `updated.id` swapped for `updated`. */
function replaceById<T extends { id: string }>(items: T[], updated: T): T[] {
  return items.map((item) => (item.id === updated.id ? updated : item));
}
