import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { ApiError } from "@/services/api-error";
import * as authApi from "@/services/auth-api";
import * as financeApi from "@/services/finance-api";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import { createdOnServer, makeTransaction, signInWithData, testUser } from "@/test-utils/fixtures";

/** Welcome setup for new accounts, plus the Dashboard's "Get started" card. */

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
    expect(screen.getByText("Step 1 of 3")).toBeTruthy();
  });

  it("saves income, suggested budgets and this month's salary, then opens the Dashboard", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/onboarding" });

    // Step 1: income (payday defaults to the 1st).
    await typeInto("Monthly income in rupees", "50,000");
    await pressButton("Continue");

    // Step 2: suggestions from ₹50,000 – Groceries 10%, Dining 8%, Health 4%.
    expect(screen.getByLabelText("Groceries monthly limit in rupees").props.value).toBe("5000");
    expect(screen.getByLabelText("Dining monthly limit in rupees").props.value).toBe("4000");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Budget for Health" })); // untick
    await pressButton("Continue");

    // Step 3: add this month's salary (ticked by default), then finish.
    expect(screen.getByText("Add salary of ₹50,000")).toBeTruthy();
    await pressButton("Finish");

    expect(finance.createBudget.mock.calls).toEqual([
      ["groceries", 500_000],
      ["dining", 400_000],
    ]);
    expect(finance.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "income",
        amount: 5_000_000,
        categoryId: "salary",
        merchant: "Salary",
        isRecurring: true,
      }),
    );
    expect(auth.updateProfile).toHaveBeenCalledWith({
      onboardingCompleted: true,
      monthlyIncome: 5_000_000,
      payday: 1,
    });
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("You're all set!")).toBeTruthy();
    expect(screen.getByLabelText("Income: ₹50,000")).toBeTruthy();
  });

  it("can be skipped entirely, saving nothing but the 'done' flag", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/onboarding" });

    await pressButton("Skip all");

    expect(auth.updateProfile).toHaveBeenCalledWith({ onboardingCompleted: true });
    expect(finance.createBudget).not.toHaveBeenCalled();
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("Get started")).toBeTruthy();
  });

  it("asks for income or a skip, and lets each step be skipped", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });

    await pressButton("Continue");
    expect(screen.getByText("Enter your monthly income, or tap Skip.")).toBeTruthy();

    await pressButton("Skip this step");
    // Without income nothing is pre-filled; typing an amount ticks the row.
    expect(screen.getByLabelText("Dining monthly limit in rupees").props.value).toBe("");
    await typeInto("Dining monthly limit in rupees", "3000");
    expect(screen.getByRole("checkbox", { name: "Budget for Dining" }).props.accessibilityState)
      .toEqual({ checked: true });
    await pressButton("Continue");

    // No income → no salary offer.
    expect(screen.queryByText(/Add salary/)).toBeNull();
    await pressButton("Finish");

    expect(finance.createBudget).toHaveBeenCalledWith("dining", 300_000);
    expect(finance.createTransaction).not.toHaveBeenCalled();
    expect(auth.updateProfile).toHaveBeenCalledWith({ onboardingCompleted: true });
  });

  it("can be retried after a failure without creating anything twice", async () => {
    auth.updateProfile.mockRejectedValueOnce(new ApiError("Can't reach the server.", undefined));
    const router = await renderRouter("src/app", { initialUrl: "/onboarding" });

    await typeInto("Monthly income in rupees", "50000");
    await pressButton("Continue");
    await pressButton("Continue");
    await pressButton("Finish");

    expect(screen.getByText("Can't reach the server.")).toBeTruthy();
    expect(router.getPathname()).toBe("/onboarding");
    const budgetsAfterFirstTry = finance.createBudget.mock.calls.length;

    await pressButton("Finish");

    expect(finance.createBudget.mock.calls.length).toBe(budgetsAfterFirstTry);
    expect(finance.createTransaction).toHaveBeenCalledTimes(1);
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

  it("goes back to the income step with the income still filled in", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly income in rupees", "50,000");
    await pressButton("Continue");
    expect(screen.getByText("Step 2 of 3")).toBeTruthy();

    await pressButton("Back");

    expect(screen.getByText("Step 1 of 3")).toBeTruthy();
    expect(screen.getByLabelText("Monthly income in rupees").props.value).toBe("50,000");
  });

  it("keeps budget edits when returning with the same income", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly income in rupees", "50000");
    await pressButton("Continue");
    await typeInto("Groceries monthly limit in rupees", "7000");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Budget for Health" })); // untick

    await pressButton("Back");
    await pressButton("Continue");

    expect(limitOf("Groceries")).toBe("7000");
    expect(isTicked("Health")).toBe(false);
  });

  it("refreshes untouched suggestions when the income changes, keeping edited rows", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly income in rupees", "50000");
    await pressButton("Continue");
    await typeInto("Groceries monthly limit in rupees", "7000");

    await pressButton("Back");
    await typeInto("Monthly income in rupees", "100000");
    await pressButton("Continue");

    expect(limitOf("Groceries")).toBe("7000"); // the user's value
    expect(limitOf("Dining")).toBe("8000"); // 8% of the new ₹1,00,000
  });

  it("restores the budget rows after skipping the step and coming back", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly income in rupees", "50000");
    await pressButton("Continue");
    await pressButton("Skip this step");
    expect(screen.getByText("Step 3 of 3")).toBeTruthy();

    await pressButton("Back");
    expect(isTicked("Groceries")).toBe(true);
    expect(limitOf("Groceries")).toBe("5000");

    // Continuing this time does create the budgets.
    await pressButton("Continue");
    await pressButton("Finish");
    expect(finance.createBudget).toHaveBeenCalledWith("groceries", 500_000);
  });

  it("doesn't create budgets that were skipped", async () => {
    await renderRouter("src/app", { initialUrl: "/onboarding" });
    await typeInto("Monthly income in rupees", "50000");
    await pressButton("Continue");
    await pressButton("Skip this step");
    await pressButton("Finish");

    expect(finance.createBudget).not.toHaveBeenCalled();
    expect(auth.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ onboardingCompleted: true, monthlyIncome: 5_000_000 }),
    );
  });
});

describe("Dashboard 'Get started' card", () => {
  it("shows next steps while there are no transactions", async () => {
    signInWithData([]);
    await renderRouter("src/app", { initialUrl: "/dashboard" });
    expect(screen.getByText("Get started")).toBeTruthy();
    // The fixture user already has a budget, so only the transaction action is offered.
    expect(screen.getByRole("button", { name: /^Add your first transaction/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Set a monthly budget/ })).toBeNull();
  });

  it("disappears once there is data", async () => {
    signInWithData([makeTransaction()]);
    await renderRouter("src/app", { initialUrl: "/dashboard" });
    expect(screen.queryByText("Get started")).toBeNull();
  });
});

describe("Edit profile: income and payday", () => {
  it("updates income and payday later", async () => {
    signInWithData();
    await renderRouter("src/app", { initialUrl: "/edit-profile" });

    await typeInto("Monthly income in rupees", "60000");
    await fireEvent.press(screen.getByRole("button", { name: /^Paid on/ }));
    await pressButton("25th of the month");
    await pressButton("Save changes");

    expect(auth.updateProfile).toHaveBeenCalledWith({
      name: "Ajjai",
      monthlyIncome: 6_000_000,
      payday: 25,
    });
  });
});
