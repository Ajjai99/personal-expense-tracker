import { Alert } from "react-native";
import { act, fireEvent, renderRouter, screen, testRouter } from "expo-router/testing-library";

import * as financeApi from "@/services/finance-api";
import { useFinanceStore } from "@/store/finance-store";
import {
  makeTransaction,
  signInWithData,
  testAccounts,
  testCategories,
} from "@/test-utils/fixtures";

/** Manage Accounts / Manage Categories, driven through the real routes with a mocked API. */

jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const api = jest.mocked(financeApi);

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  // "Cash" and "Groceries" are used by one transaction each; others are unused.
  signInWithData([makeTransaction({ id: "t1", categoryId: "groceries", accountId: "cash" })]);
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  // Reloads after a delete return the same reference data.
  api.fetchCategories.mockResolvedValue(testCategories);
  api.fetchAccounts.mockResolvedValue(testAccounts);
  api.fetchBudgets.mockResolvedValue([]);
  api.fetchAllTransactions.mockResolvedValue([]);
});

afterEach(() => alertSpy.mockRestore());

const pressButton = (name: string | RegExp) => fireEvent.press(screen.getByRole("button", { name }));

/** Presses a button inside the most recent Alert.alert(...) call. */
async function pressAlertButton(text: string) {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as { text: string; onPress?: () => void }[];
  await act(async () => buttons.find((button) => button.text === text)?.onPress?.());
}

describe("Accounts", () => {
  it("is reachable from Profile and lists accounts with usage", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/profile" });

    await pressButton(/^Accounts/);
    expect(router.getPathname()).toBe("/accounts");
    expect(screen.getByLabelText("Everyday, ··4021 · 0 transactions")).toBeTruthy();
    expect(screen.getByLabelText("Cash, 1 transaction")).toBeTruthy();
  });

  it("adds an account with its last 4 digits", async () => {
    api.createAccount.mockResolvedValue({ id: "hdfc", name: "HDFC Credit Card", mask: "9876" });
    await renderRouter("src/app", { initialUrl: "/accounts" });

    await pressButton("Add account");
    await fireEvent.changeText(screen.getByLabelText("Account name"), "  HDFC Credit Card ");
    await fireEvent.changeText(screen.getByLabelText("Last 4 digits"), "98-76");
    await pressButton("Save account");

    expect(api.createAccount).toHaveBeenCalledWith({ name: "HDFC Credit Card", mask: "9876" });
    expect(screen.getByLabelText("HDFC Credit Card, ··9876 · 0 transactions")).toBeTruthy();
  });

  it("validates the form before calling the server", async () => {
    await renderRouter("src/app", { initialUrl: "/accounts" });

    await pressButton("Add account");
    await fireEvent.changeText(screen.getByLabelText("Last 4 digits"), "12");
    await pressButton("Save account");

    expect(screen.getByText("Please enter a name.")).toBeTruthy();
    expect(api.createAccount).not.toHaveBeenCalled();
  });

  it("renames an account, removes its digits and finishes on the Dashboard", async () => {
    api.updateAccount.mockResolvedValue({ id: "everyday", name: "Bank Account" });
    const router = await renderRouter("src/app", { initialUrl: "/profile" });

    await pressButton(/^Accounts/);
    await fireEvent.press(screen.getByLabelText(/^Everyday,/));
    await fireEvent.changeText(screen.getByLabelText("Account name"), "Bank Account");
    await fireEvent.changeText(screen.getByLabelText("Last 4 digits"), "");
    await pressButton("Save changes");

    expect(api.updateAccount).toHaveBeenCalledWith("everyday", { name: "Bank Account", mask: null });
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("Account updated")).toBeTruthy();
    expect(testRouter.canGoBack()).toBe(false);
  });

  it("stays on the list after adding, so several can be added in a row", async () => {
    api.createAccount.mockResolvedValue({ id: "upi", name: "UPI Wallet" });
    const router = await renderRouter("src/app", { initialUrl: "/accounts" });

    await pressButton("Add account");
    await fireEvent.changeText(screen.getByLabelText("Account name"), "UPI Wallet");
    await pressButton("Save account");

    expect(router.getPathname()).toBe("/accounts");
  });

  it("deletes an unused account after confirmation", async () => {
    api.deleteAccount.mockResolvedValue();
    await renderRouter("src/app", { initialUrl: "/accounts" });

    await fireEvent.press(screen.getByLabelText(/^Savings,/));
    await pressButton("Delete account");
    await pressAlertButton("Delete");

    expect(api.deleteAccount).toHaveBeenCalledWith("savings", undefined);
    expect(screen.getByText('"Savings" deleted')).toBeTruthy();
    expect(screen.getByText("Hi, Ajjai 👋")).toBeTruthy(); // on the Dashboard
  });

  it("asks where to move transactions before deleting a used account", async () => {
    api.deleteAccount.mockResolvedValue();
    await renderRouter("src/app", { initialUrl: "/accounts" });

    await fireEvent.press(screen.getByLabelText(/^Cash,/));
    await pressButton("Delete account");

    expect(screen.getByText('Move 1 transaction from "Cash" to…')).toBeTruthy();
    await pressButton("Everyday");
    await pressAlertButton("Move and delete");

    expect(api.deleteAccount).toHaveBeenCalledWith("cash", "everyday");
  });
});

describe("Categories", () => {
  it("shows expense and income categories on separate tabs", async () => {
    await renderRouter("src/app", { initialUrl: "/categories" });

    expect(screen.getByLabelText("Groceries, 1 transaction")).toBeTruthy();
    expect(screen.queryByLabelText(/^Salary,/)).toBeNull();

    await fireEvent.press(screen.getByRole("tab", { name: "Income" }));
    expect(screen.getByLabelText("Salary, 0 transactions")).toBeTruthy();
  });

  it("creates a category with the chosen icon and colour", async () => {
    api.createCategory.mockImplementation(async (input) => ({ id: "pets", ...input }));
    await renderRouter("src/app", { initialUrl: "/categories" });

    await pressButton("Add expense category");
    await fireEvent.changeText(screen.getByLabelText("Category name"), "Pets");
    await pressButton("Icon paw");
    await pressButton("Colour #F472B6");
    await pressButton("Save category");

    expect(api.createCategory).toHaveBeenCalledWith({
      name: "Pets",
      icon: "paw-outline",
      color: "#F472B6",
      kind: "expense",
    });
    expect(screen.getByLabelText("Pets, 0 transactions")).toBeTruthy();
  });

  it("moves a used category's transactions to a category of the same kind", async () => {
    api.deleteCategory.mockResolvedValue();
    await renderRouter("src/app", { initialUrl: "/categories" });

    await fireEvent.press(screen.getByLabelText(/^Groceries,/));
    await pressButton("Delete category");

    // Only expense categories (not income ones, not itself) are offered.
    expect(screen.getByRole("button", { name: "Dining" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Salary" })).toBeNull();
    await pressButton("Dining");
    await pressAlertButton("Move and delete");

    expect(api.deleteCategory).toHaveBeenCalledWith("groceries", "dining");
    expect(screen.getByText('"Groceries" deleted')).toBeTruthy();
  });

  it("finishes on the Dashboard after editing a category", async () => {
    api.updateCategory.mockImplementation(async (id, changes) => ({
      ...testCategories.find((c) => c.id === id)!,
      ...changes,
    }));
    const router = await renderRouter("src/app", { initialUrl: "/profile" });

    await pressButton(/^Categories/);
    await fireEvent.press(screen.getByLabelText(/^Dining,/));
    await fireEvent.changeText(screen.getByLabelText("Category name"), "Eating out");
    await pressButton("Save changes");

    expect(api.updateCategory).toHaveBeenCalledWith("dining", expect.objectContaining({ name: "Eating out" }));
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("Category updated")).toBeTruthy();
    expect(testRouter.canGoBack()).toBe(false);
  });

  it("can be created from Add Expense with '+ New' and returns there", async () => {
    api.createCategory.mockImplementation(async (input) => ({ id: "rent", ...input }));
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    await fireEvent.press(screen.getByLabelText("Add transaction"));
    await fireEvent.press(screen.getByRole("tab", { name: "Income" }));
    await pressButton("New");
    expect(router.getPathname()).toBe("/categories");

    await fireEvent.changeText(screen.getByLabelText("Category name"), "Rent received");
    await pressButton("Save category");

    expect(api.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Rent received", kind: "income" }),
    );
    expect(router.getPathname()).toBe("/add-expense");
    expect(screen.getByRole("button", { name: "Rent received" })).toBeTruthy();
    expect(useFinanceStore.getState().categories.at(-1)?.name).toBe("Rent received");
  });
});
