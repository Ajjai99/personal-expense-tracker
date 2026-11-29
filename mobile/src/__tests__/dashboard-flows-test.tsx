import { Alert } from "react-native";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { makeTransaction, signInWithData } from "@/test-utils/fixtures";

/** Integration tests for the Home tab and the screens it links to. */

jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

/** A date early in the current month (never in the future). */
function thisMonth(day: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()), 9).toISOString();
}

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  signInWithData([
    makeTransaction({ id: "coffee", amount: 45000, date: thisMonth(2) }),
    makeTransaction({
      id: "salary",
      type: "income",
      amount: 5_000_000,
      categoryId: "salary",
      merchant: "Salary",
      date: thisMonth(1),
    }),
  ]);
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => alertSpy.mockRestore());

describe("Dashboard", () => {
  it("greets the signed-in user and shows this month's totals", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    expect(screen.getByText("Hi, Ajjai 👋")).toBeTruthy();
    expect(screen.getByLabelText("Income: ₹50,000")).toBeTruthy();
    expect(screen.getByLabelText("Expenses: ₹450")).toBeTruthy();
    expect(screen.getByLabelText("Savings: ₹49,550")).toBeTruthy();
    expect(screen.getByLabelText("Budget status: 1 of 1 budgets on track")).toBeTruthy();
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
    expect(
      screen.getByText("Spending trends and tips will appear here. Coming soon."),
    ).toBeTruthy();
  });
});
