/**
 * Shared test data and helpers. Lives outside `__tests__/` so Jest doesn't
 * treat it as a test file.
 */
import type { User } from "@/services/auth-api";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import type { Account, Budget, Category, NewTransaction, Transaction } from "@/types/finance";

export const testUser: User = {
  id: "user-1",
  name: "Ajjai",
  email: "ajjai@example.com",
  createdAt: "2026-11-01T00:00:00Z",
  monthlyIncome: null,
  payday: null,
  onboardingCompleted: true,
};

export const testCategories: Category[] = [
  { id: "dining", name: "Dining", icon: "restaurant-outline", color: "#A855F7", kind: "expense" },
  { id: "groceries", name: "Groceries", icon: "cart-outline", color: "#24C9A0", kind: "expense" },
  { id: "health", name: "Health", icon: "heart-outline", color: "#FB7185", kind: "expense" },
  { id: "salary", name: "Salary", icon: "briefcase-outline", color: "#16D69A", kind: "income" },
  { id: "freelance", name: "Freelance", icon: "laptop-outline", color: "#16D69A", kind: "income" },
];

export const testAccounts: Account[] = [
  { id: "everyday", name: "Everyday", mask: "4021" },
  { id: "savings", name: "Savings" },
  { id: "cash", name: "Cash" },
];

export const testBudgets: Budget[] = [{ id: "budget-1", categoryId: "dining", limit: 2_000_000 }];

let counter = 0;

/** Builds a transaction with sensible defaults (₹450 at Starbucks, now). */
export function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  counter += 1;
  return {
    id: `tx-${counter}`,
    type: "expense",
    amount: 45000,
    categoryId: "dining",
    accountId: "everyday",
    merchant: "Starbucks Coffee",
    date: new Date().toISOString(),
    isRecurring: false,
    ...overrides,
  };
}

/** Echoes a new transaction back the way the API does, with a server id. */
export function createdOnServer(input: NewTransaction): Transaction {
  counter += 1;
  return { ...input, id: `server-${counter}` };
}

/** Puts the app in a signed-in state with the given data already loaded. */
export function signInWithData(transactions: Transaction[] = []): void {
  useAuthStore.setState({ status: "signedIn", user: testUser, accessToken: "test-access-token" });
  useFinanceStore.setState({
    categories: testCategories,
    accounts: testAccounts,
    budgets: testBudgets,
    transactions,
    status: "ready",
    isRefreshing: false,
    error: null,
  });
}

/** Signed-out app with empty data (the state after launch with no saved session). */
export function signOut(): void {
  useAuthStore.setState({ status: "signedOut", user: null, accessToken: null });
  useFinanceStore.getState().reset();
}
