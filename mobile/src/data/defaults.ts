import { Colors } from "@/theme";
import type { Account, Budget, Category } from "@/types/finance";
import { rupeesToPaise } from "@/utils/money";

/**
 * Stand-in for the signed-in user until authentication is connected.
 * TODO(auth): replace usages with the user returned by the `/me` endpoint.
 */
export const demoUser = {
  name: "Ajjai",
};

export const CategoryIds = {
  dining: "dining",
  groceries: "groceries",
  transport: "transport",
  shopping: "shopping",
  health: "health",
  housing: "housing",
  entertainment: "entertainment",
  salary: "salary",
  freelance: "freelance",
  otherIncome: "other-income",
} as const;

export const AccountIds = {
  everyday: "everyday",
  savings: "savings",
  cash: "cash",
} as const;

export const defaultCategories: Category[] = [
  { id: CategoryIds.dining, name: "Dining", icon: "restaurant-outline", color: Colors.purple, kind: "expense" },
  { id: CategoryIds.groceries, name: "Groceries", icon: "cart-outline", color: Colors.teal, kind: "expense" },
  { id: CategoryIds.transport, name: "Transport", icon: "bus-outline", color: Colors.indigo, kind: "expense" },
  { id: CategoryIds.shopping, name: "Shopping", icon: "bag-handle-outline", color: Colors.blue, kind: "expense" },
  { id: CategoryIds.health, name: "Health", icon: "heart-outline", color: Colors.rose, kind: "expense" },
  { id: CategoryIds.housing, name: "Housing", icon: "home-outline", color: Colors.orange, kind: "expense" },
  { id: CategoryIds.entertainment, name: "Entertainment", icon: "film-outline", color: Colors.yellow, kind: "expense" },
  { id: CategoryIds.salary, name: "Salary", icon: "briefcase-outline", color: Colors.success, kind: "income" },
  { id: CategoryIds.freelance, name: "Freelance", icon: "laptop-outline", color: Colors.success, kind: "income" },
  { id: CategoryIds.otherIncome, name: "Other", icon: "add-circle-outline", color: Colors.success, kind: "income" },
];

export const defaultAccounts: Account[] = [
  { id: AccountIds.everyday, name: "Everyday", mask: "4021" },
  { id: AccountIds.savings, name: "Savings", mask: "7788" },
  { id: AccountIds.cash, name: "Cash" },
];

export const defaultBudgets: Budget[] = [
  { id: "budget-dining", categoryId: CategoryIds.dining, limit: rupeesToPaise(20000) },
  { id: "budget-groceries", categoryId: CategoryIds.groceries, limit: rupeesToPaise(14000) },
  { id: "budget-transport", categoryId: CategoryIds.transport, limit: rupeesToPaise(9000) },
  { id: "budget-shopping", categoryId: CategoryIds.shopping, limit: rupeesToPaise(12000) },
  { id: "budget-entertainment", categoryId: CategoryIds.entertainment, limit: rupeesToPaise(3000) },
];
