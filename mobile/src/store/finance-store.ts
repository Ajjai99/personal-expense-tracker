import { create } from "zustand";

import { defaultAccounts, defaultBudgets, defaultCategories } from "@/data/defaults";
import { generateMockTransactions } from "@/data/mock-transactions";
import type {
  Account,
  Budget,
  Category,
  NewTransaction,
  Transaction,
} from "@/types/finance";

interface FinanceState {
  /** Sorted newest first. */
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  budgets: Budget[];

  addTransaction: (input: NewTransaction) => Transaction;
  updateTransaction: (id: string, changes: Partial<NewTransaction>) => void;
  deleteTransaction: (id: string) => void;
}

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortNewestFirst(transactions: Transaction[]) {
  return [...transactions].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * In-memory app data. Seeded with demo transactions for now; will be
 * backed by the API (and persisted locally) in later phases.
 */
export const useFinanceStore = create<FinanceState>()((set) => ({
  transactions: generateMockTransactions(new Date()),
  categories: defaultCategories,
  accounts: defaultAccounts,
  budgets: defaultBudgets,

  addTransaction: (input) => {
    const transaction: Transaction = { ...input, id: createId() };
    set((state) => ({
      transactions: sortNewestFirst([transaction, ...state.transactions]),
    }));
    return transaction;
  },

  updateTransaction: (id, changes) =>
    set((state) => ({
      transactions: sortNewestFirst(
        state.transactions.map((tx) => (tx.id === id ? { ...tx, ...changes } : tx)),
      ),
    })),

  deleteTransaction: (id) =>
    set((state) => ({
      transactions: state.transactions.filter((tx) => tx.id !== id),
    })),
}));
