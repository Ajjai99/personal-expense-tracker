import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { ApiError } from "@/services/api-error";
import * as authApi from "@/services/auth-api";
import * as financeApi from "@/services/finance-api";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import { createdOnServer, signInWithData, testUser } from "@/test-utils/fixtures";

/** Welcome setup for new accounts, and setting the monthly limit later on its own screen. */

jest.mock("@/services/auth-api");
jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const auth = jest.mocked(authApi);
const finance = jest.mocked(financeApi);

const pressButton = (name: string | RegExp) => fireEvent.press(screen.getByRole("button", { name }));
const typeInto = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

/** Signed in as a brand-new account (setup not done yet), with no budgets. */
function signInAsNewUser() {
  signInWithData();
  useAuthStore.setState({ user: { ...testUser, onboardingCompleted: false } });
  useFinanceStore.setState({ budgets: [] });
}

beforeEach(() => {
  jest.clearAllMocks();
  signInAsNewUser();
  // The server echoes profile changes back on the user.
  auth.updateProfile.mockImplementation(async (changes) => ({
    ...useAuthStore.getState().user!,
    ...changes,
    onboardingCompleted: changes.onboardingCompleted ?? false,
  }));
  finance.createBudget.mockImplementation(async (categoryId, limit) => ({
    id: `b-${categoryId}`,
    categoryId,
    limit,
  }));
  finance.createTransaction.mockImplementation(async (input) => createdOnServer(input));
});

describe("Welcome setup", () => {
  it("is where a new account lands, and the app stays out of reach until it's done", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });
    expect(router.getPathname()).toBe("/onboarding");
    expect(screen.getByText("Step 1 of 2")).toBeTruthy();
  });

  it("saves the monthly limit and suggested budgets, then opens the Dashboard", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/onboarding" });

    // Step 1: monthly spending limit.
    await typeInto("Monthly spending limit in rupees", "30,000");
    await pressButton("Continue");

    // Step 2: suggestions from ₹30,000 – Groceries 15%, Dining 10%, Health 5%.
    expect(screen.getByLabelText("Groceries monthly limit in rupees").props.value).toBe("4500");
    expect(screen.getByLabelText("Dining monthly limit in rupees").props.value).toBe("3000");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Budget for Health" })); // untick
    await pressButton("Finish");

    expect(finance.createBudget.mock.calls).toEqual([
      ["groceries", 450_000],
      ["dining", 300_000],
    ]);
    expect(finance.createTransaction).not.toHaveBeenCalled();
    expect(auth.updateProfile).toHaveBeenCalledWith({
      onboardingCompleted: true,
      monthlyLimit: 3_000_000,
    });
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("You're all set!")).toBeTruthy();
    // Nothing spent yet, so the whole limit is left.
    expect(screen.getByLabelText("Left of ₹30,000 this month: ₹30,000")).toBeTruthy();
  });

  it("can be skipped entirely, saving nothing but the 'done' flag", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/onboarding" });

    await pressButton("Skip all");

    expect(auth.updateProfile).toHaveBeenCalledWith({ onboardingCompleted: true });
    expect(finance.createBudget).not.toHaveBeenCalled();
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("No expenses yet. Tap + to add your first one.")).toBeTruthy();
  });

  it("asks for a limit or a skip, and lets each step be skipped", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });

    await pressButton("Continue");
    expect(screen.getByText("Enter a monthly limit, or tap Skip.")).toBeTruthy();

    await pressButton("Skip this step");
    // Without a limit nothing is pre-filled; typing an amount ticks the row.
    expect(screen.getByLabelText("Dining monthly limit in rupees").props.value).toBe("");
    await typeInto("Dining monthly limit in rupees", "3000");
    expect(screen.getByRole("checkbox", { name: "Budget for Dining" }).props.accessibilityState)
      .toEqual({ checked: true });
    await pressButton("Finish");

    expect(finance.createBudget).toHaveBeenCalledWith("dining", 300_000);
    expect(auth.updateProfile).toHaveBeenCalledWith({ onboardingCompleted: true });
  });

  it("can be retried after a failure without creating anything twice", async () => {
    auth.updateProfile.mockRejectedValueOnce(new ApiError("Can't reach the server.", undefined));
    const router = await renderRouter("src/app", { initialUrl: "/onboarding" });

    await typeInto("Monthly spending limit in rupees", "30000");
    await pressButton("Continue");
    await pressButton("Finish");

    expect(screen.getByText("Can't reach the server.")).toBeTruthy();
    expect(router.getPathname()).toBe("/onboarding");
    const budgetsAfterFirstTry = finance.createBudget.mock.calls.length;

    await pressButton("Finish");

    expect(budgetsAfterFirstTry).toBeGreaterThan(0);
    expect(finance.createBudget.mock.calls.length).toBe(budgetsAfterFirstTry);
    expect(router.getPathname()).toBe("/dashboard");
  });
});

describe("Welcome setup: moving back and forth", () => {
  const limitOf = (name: string) =>
    screen.getByLabelText(`${name} monthly limit in rupees`).props.value;
  const isTicked = (name: string) =>
    screen.getByRole("checkbox", { name: `Budget for ${name}` }).props.accessibilityState.checked;

  it("has no Back on the first step", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  });

  it("goes back to the limit step with the limit still filled in", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly spending limit in rupees", "30,000");
    await pressButton("Continue");
    expect(screen.getByText("Step 2 of 2")).toBeTruthy();

    await pressButton("Back");

    expect(screen.getByText("Step 1 of 2")).toBeTruthy();
    expect(screen.getByLabelText("Monthly spending limit in rupees").props.value).toBe("30,000");
  });

  it("keeps budget edits when returning with the same limit", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly spending limit in rupees", "30000");
    await pressButton("Continue");
    await typeInto("Groceries monthly limit in rupees", "7000");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Budget for Health" })); // untick

    await pressButton("Back");
    await pressButton("Continue");

    expect(limitOf("Groceries")).toBe("7000");
    expect(isTicked("Health")).toBe(false);
  });

  it("refreshes untouched suggestions when the limit changes, keeping edited rows", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly spending limit in rupees", "30000");
    await pressButton("Continue");
    await typeInto("Groceries monthly limit in rupees", "7000");

    await pressButton("Back");
    await typeInto("Monthly spending limit in rupees", "60000");
    await pressButton("Continue");

    expect(limitOf("Groceries")).toBe("7000"); // the user's value
    expect(limitOf("Dining")).toBe("6000"); // 10% of the new ₹60,000
  });

  it("saves the limit but no budgets when the budget step is skipped", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly spending limit in rupees", "30000");
    await pressButton("Continue");
    await pressButton("Skip and finish");

    expect(finance.createBudget).not.toHaveBeenCalled();
    expect(auth.updateProfile).toHaveBeenCalledWith({
      onboardingCompleted: true,
      monthlyLimit: 3_000_000,
    });
  });
});

describe("Monthly limit screen", () => {
  it("is opened from the Account tab, apart from Edit profile", async () => {
    signInWithData();
    const router = await renderRouter("src/app", { initialUrl: "/profile" });

    await pressButton("Monthly limit, Not set");
    expect(router.getPathname()).toBe("/monthly-limit");
  });

  it("sets the monthly limit later", async () => {
    signInWithData();
    await renderRouter("src/app", { initialUrl: "/monthly-limit" });

    await typeInto("Monthly spending limit in rupees", "25000");
    await pressButton("Save limit");

    expect(auth.updateProfile).toHaveBeenCalledWith({ monthlyLimit: 2_500_000 });
    expect(screen.getByText("Monthly limit saved")).toBeTruthy();
  });

  it("asks for an amount instead of saving an empty limit", async () => {
    signInWithData();
    await renderRouter("src/app", { initialUrl: "/monthly-limit" });

    await pressButton("Save limit");

    expect(screen.getByText("Enter your monthly limit.")).toBeTruthy();
    expect(auth.updateProfile).not.toHaveBeenCalled();
  });

  it("removes the limit", async () => {
    signInWithData();
    useAuthStore.setState({ user: { ...testUser, monthlyLimit: 2_500_000 } });
    await renderRouter("src/app", { initialUrl: "/monthly-limit" });

    expect(screen.getByLabelText("Monthly spending limit in rupees").props.value).toBe("25000");
    await pressButton("Remove limit");

    expect(auth.updateProfile).toHaveBeenCalledWith({ monthlyLimit: null });
  });

  it("is no longer part of Edit profile", async () => {
    signInWithData();
    await renderRouter("src/app", { initialUrl: "/edit-profile" });

    expect(screen.queryByLabelText("Monthly spending limit in rupees")).toBeNull();
  });
});
