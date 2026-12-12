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
  it("shows the date and what was spent this month", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    expect(screen.getByLabelText(/^Today, /)).toBeTruthy();
    expect(screen.getByText("This month's spend")).toBeTruthy();
    expect(screen.getAllByText("₹5,450").length).toBeGreaterThan(0);
    expect(screen.queryByText(/income/i)).toBeNull();
  });

  it("keeps to the four sections of the design", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    expect(screen.queryByText(/^Hi, /)).toBeNull();
    expect(screen.queryByText("Expenses breakdown")).toBeNull();
    expect(screen.queryByLabelText(/^Budget status:/)).toBeNull();
    expect(screen.queryByRole("tab", { name: "Week" })).toBeNull();
  });

  it("lists the latest expenses and opens one for editing", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    expect(screen.getByText("Recent expenses")).toBeTruthy();
    expect(screen.getByLabelText(/^Starbucks Coffee,/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/^Vegetables,/));
    expect(router.getPathname()).toBe("/transaction/veg");
  });

  it("opens all transactions from See all", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByRole("link", { name: "See all" }));
    expect(router.getPathname()).toBe("/activity");
  });

  it("offers to set a monthly limit when none is set", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByRole("button", { name: "Set a monthly spending limit" }));
    expect(router.getPathname()).toBe("/monthly-limit");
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

  it("explains that notifications are not available yet", async () => {
    await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByRole("button", { name: "Notifications" }));
    expect(within(getDialog()).getByText("Notifications")).toBeTruthy();
    await pressDialogButton("OK");
    expect(queryDialog()).toBeNull();
  });

  it("opens the Account tab from the settings button", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByRole("button", { name: "Settings" }));
    expect(router.getPathname()).toBe("/profile");
  });
});
