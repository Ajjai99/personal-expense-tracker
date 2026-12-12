import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { useAuthStore } from "@/store/auth-store";
import { makeTransaction, signInWithData, testUser } from "@/test-utils/fixtures";
import { formatMonthYear } from "@/utils/date";

/** Insights tab rendered through the real routes. Calculations are unit tested separately. */

jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

/** A date earlier in the current month (never in the future). */
function thisMonth(day: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()), 9).toISOString();
}

it("explains that insights need some expenses first", async () => {
  signInWithData([]);
  await renderRouter("src/app", { initialUrl: "/insights" });

  expect(screen.getByText("Nothing to analyse yet")).toBeTruthy();
});

it("shows this month's figures, the safe daily amount, top categories and the trend", async () => {
  signInWithData([
    makeTransaction({ merchant: "Swiggy", categoryId: "dining", amount: 60_000, date: thisMonth(1) }),
    makeTransaction({ merchant: "Swiggy", categoryId: "dining", amount: 40_000, date: thisMonth(1) }),
    makeTransaction({
      merchant: "Netflix",
      categoryId: "health",
      amount: 60_000,
      isRecurring: true,
      date: thisMonth(1),
    }),
  ]);
  await renderRouter("src/app", { initialUrl: "/dashboard" });
  await fireEvent.press(screen.getByRole("tab", { name: "Insights" }));

  // This month so far: ₹1,600 spent (the amount also appears on the Dashboard tab).
  expect(screen.getByText("spent this month")).toBeTruthy();
  expect(screen.getAllByText("₹1,600").length).toBeGreaterThan(0);
  expect(screen.queryByText(/income/i)).toBeNull();
  // No monthly limit set, so the tile offers to set one.
  expect(screen.getByRole("button", { name: /^Safe to spend: set a monthly limit/ })).toBeTruthy();
  // Top categories, with amounts.
  expect(screen.getByLabelText("Dining, ₹1,000, 63%")).toBeTruthy();
  expect(screen.getByLabelText("Health, ₹600, 37%")).toBeTruthy();
  // Six-month trend, described for screen readers.
  expect(screen.getByLabelText(/^Spending per month\. .* so far: ₹1,600$/)).toBeTruthy();
  // Sections that are not part of the design.
  expect(screen.queryByText("Month-end forecast")).toBeNull();
  expect(screen.queryByText("Where you spent most")).toBeNull();
  expect(screen.queryByText("Recurring payments")).toBeNull();
});

it("shows how much is safe to spend per day under the monthly limit", async () => {
  signInWithData([makeTransaction({ categoryId: "dining", amount: 1_000_000, date: thisMonth(1) })]);
  useAuthStore.setState({ user: { ...testUser, monthlyLimit: 4_000_000 } });
  await renderRouter("src/app", { initialUrl: "/insights" });

  // ₹30,000 left, spread over the rest of the month (today included).
  const now = new Date();
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const perDay = Math.floor(3_000_000 / daysLeft / 100).toLocaleString("en-IN");
  expect(screen.getByLabelText(new RegExp(`^Safe to spend: ₹${perDay}`))).toBeTruthy();
});

it("can look back at an earlier month", async () => {
  const lastMonth = new Date();
  lastMonth.setDate(1);
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  const tenth = new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 10, 9);
  signInWithData([makeTransaction({ categoryId: "dining", amount: 250_000, date: tenth.toISOString() })]);
  await renderRouter("src/app", { initialUrl: "/insights" });

  // Nothing this month yet.
  expect(screen.getByText("Nothing to analyse yet")).toBeTruthy();

  await fireEvent.press(screen.getByRole("button", { name: /^Choose month/ }));
  await fireEvent.press(screen.getByText(formatMonthYear(lastMonth)));

  expect(screen.getAllByText("₹2,500").length).toBeGreaterThan(0);
  expect(screen.getByLabelText(/^Daily average: /)).toBeTruthy();
});
