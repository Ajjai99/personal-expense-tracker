import { Alert } from "react-native";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { useFinanceStore } from "@/store/finance-store";
import type { Transaction } from "@/types/finance";

/** Integration tests for the Home tab and the screens it links to. */

const initialState = useFinanceStore.getState();

/** Two transactions this month: ₹50,000 in, ₹450 out. */
function thisMonth(day: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()), 9).toISOString();
}

const transactions: Transaction[] = [
  {
    id: "coffee",
    type: "expense",
    amount: 45000,
    categoryId: "dining",
    accountId: "everyday",
    merchant: "Starbucks Coffee",
    date: thisMonth(2),
    isRecurring: false,
  },
  {
    id: "salary",
    type: "income",
    amount: 5000000,
    categoryId: "salary",
    accountId: "everyday",
    merchant: "Salary",
    date: thisMonth(1),
    isRecurring: true,
  },
];

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  useFinanceStore.setState({ ...initialState, transactions }, true);
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => alertSpy.mockRestore());

describe("Dashboard", () => {
  it("shows this month's totals from the store", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    expect(screen.getByText("Hi, Ajjai 👋")).toBeTruthy();
    expect(screen.getByLabelText("Income: ₹50,000")).toBeTruthy();
    expect(screen.getByLabelText("Expenses: ₹450")).toBeTruthy();
    expect(screen.getByLabelText("Savings: ₹49,550")).toBeTruthy();
  });

  it("explains that notifications are not available yet", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByRole("button", { name: "Notifications" }));
    expect(alertSpy).toHaveBeenCalledWith("Notifications", expect.any(String));
  });

  it("opens Budgets from the budget card and comes back with the back button", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByLabelText(/^Budget status:/));
    expect(router.getPathname()).toBe("/budgets");

    await fireEvent.press(screen.getByLabelText("Go back"));
    expect(router.getPathname()).toBe("/dashboard");
  });
});

describe("Placeholder tabs", () => {
  it("tells the user Insights is coming soon", async () => {
    await renderRouter("src/app", { initialUrl: "/insights" });
    expect(screen.getByText("Spending trends and tips will appear here. Coming soon.")).toBeTruthy();
  });
});
