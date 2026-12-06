import { fireEvent, renderRouter, screen, within } from "expo-router/testing-library";

import { useAuthStore } from "@/store/auth-store";
import { getDialog, pressDialogButton, queryDialog } from "@/test-utils/dialog";
import { makeTransaction, signInWithData, testUser } from "@/test-utils/fixtures";

/** Integration tests for the Home tab and the screens it links to. */

jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

/** A date early in the current month (never in the future). */
function thisMonth(day: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()), 9).toISOString();
}


beforeEach(() => {
  signInWithData([
    makeTransaction({ id: "coffee", amount: 45000, date: thisMonth(2) }),
    makeTransaction({
      id: "veg",
      amount: 500_000,
      categoryId: "groceries",
      merchant: "Vegetables",
      date: thisMonth(1),
    }),
  ]);
});


describe("Dashboard", () => {
  it("greets the signed-in user and shows what was spent this month", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    expect(screen.getByText("Hi, Ajjai 👋")).toBeTruthy();
    expect(screen.getByText(/^SPENT · /)).toBeTruthy();
    expect(screen.getAllByText("₹5,450").length).toBeGreaterThan(0);
    expect(screen.queryByText(/income/i)).toBeNull();
    expect(screen.getByLabelText("Budget status: 1 of 1 budgets on track")).toBeTruthy();
  });

  it("offers to set a monthly limit when none is set", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByRole("button", { name: "Set a monthly spending limit" }));
    expect(router.getPathname()).toBe("/edit-profile");
  });

  it("shows how much of the monthly limit is left, or how far over it is", async () => {
    useAuthStore.setState({ user: { ...testUser, monthlyLimit: 1_000_000 } });
    await renderRouter("src/app", { initialUrl: "/dashboard" });
    expect(screen.getByLabelText("Left of ₹10,000 this month: ₹4,550")).toBeTruthy();
  });

  it("shows the amount over the limit once it is exceeded", async () => {
    useAuthStore.setState({ user: { ...testUser, monthlyLimit: 500_000 } });
    await renderRouter("src/app", { initialUrl: "/dashboard" });
    expect(screen.getByLabelText("Over your ₹5,000 limit: ₹450")).toBeTruthy();
  });

  it("charts spending, with a caption saying what each point covers", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    expect(screen.getByText("Spent every 4 days")).toBeTruthy();
    await fireEvent.press(screen.getByRole("tab", { name: "Week" }));
    expect(screen.getByText("Spent per day")).toBeTruthy();
    await fireEvent.press(screen.getByRole("tab", { name: "Year" }));
    expect(screen.getByText("Spent per month")).toBeTruthy();
  });

  it("explains that notifications are not available yet", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByRole("button", { name: "Notifications" }));
    expect(within(getDialog()).getByText("Notifications")).toBeTruthy();
    await pressDialogButton("OK");
    expect(queryDialog()).toBeNull();
  });

  it("opens Budgets from the budget card and comes back with the back button", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByLabelText(/^Budget status:/));
    expect(router.getPathname()).toBe("/budgets");

    await fireEvent.press(screen.getByLabelText("Go back"));
    expect(router.getPathname()).toBe("/dashboard");
  });
});
