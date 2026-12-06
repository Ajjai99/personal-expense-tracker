import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { useAuthStore } from "@/store/auth-store";
import { makeTransaction, signInWithData, testUser } from "@/test-utils/fixtures";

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

it("shows this month's figures, top lists, recurring payments and the trend", async () => {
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
  // No monthly limit set, so there's no limit card (and nothing about income).
  expect(screen.queryByText("Monthly limit")).toBeNull();
  expect(screen.queryByText(/income/i)).toBeNull();
  // Top merchants: Swiggy twice.
  expect(screen.getByLabelText("Swiggy, ₹1,000, 2 payments")).toBeTruthy();
  // Recurring payments.
  expect(screen.getByText("Recurring payments")).toBeTruthy();
  expect(screen.getByLabelText(/^Netflix, ₹600, Last paid/)).toBeTruthy();
  // Six-month trend, described for screen readers.
  expect(screen.getByLabelText(/^Spending per month\. .* so far: ₹1,600$/)).toBeTruthy();
});

it("shows what's left of the monthly limit", async () => {
  signInWithData([makeTransaction({ categoryId: "dining", amount: 1_000_000, date: thisMonth(1) })]);
  useAuthStore.setState({ user: { ...testUser, monthlyLimit: 4_000_000 } });
  await renderRouter("src/app", { initialUrl: "/insights" });

  // ₹40,000 − ₹10,000 = ₹30,000 left.
  expect(screen.getByText("Monthly limit")).toBeTruthy();
  expect(screen.getByText("₹30,000")).toBeTruthy();
  expect(screen.getByText("left of your ₹40,000 limit")).toBeTruthy();
});
