import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { ApiError } from "@/services/api-error";
import * as financeApi from "@/services/finance-api";
import { useFinanceStore } from "@/store/finance-store";
import { createdOnServer, makeTransaction, signInWithData } from "@/test-utils/fixtures";

/**
 * Integration tests that render the real route tree in `src/app` and drive it
 * the way a user would. The API layer is mocked; its own behaviour is unit tested.
 *
 * Note: in @testing-library/react-native v14 every fireEvent call is async.
 */

jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const api = jest.mocked(financeApi);

beforeEach(() => {
  jest.clearAllMocks();
  signInWithData([
    makeTransaction({ id: "t-coffee", merchant: "Starbucks Coffee" }),
    makeTransaction({
      id: "t-salary",
      type: "income",
      amount: 5_000_000,
      categoryId: "salary",
      merchant: "Salary",
      isRecurring: true,
      date: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    }),
  ]);
  api.createTransaction.mockImplementation(async (input) => createdOnServer(input));
  api.deleteTransaction.mockResolvedValue();
});

const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const pressButton = (name: string) => fireEvent.press(screen.getByRole("button", { name }));

async function typeAmount(digits: string) {
  for (const digit of digits) {
    await press(digit);
  }
}

const latestTransaction = () => useFinanceStore.getState().transactions[0];

describe("Add expense flow", () => {
  it("opens from the tab bar, saves to the server and returns", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

    await press("Add transaction");
    expect(router.getPathname()).toBe("/add-expense");

    await typeAmount("450");
    expect(screen.getByText("₹450")).toBeTruthy();

    await pressButton("Dining");
    await fireEvent.changeText(
      screen.getByPlaceholderText("Add a note (optional)"),
      "Morning coffee",
    );
    await pressButton("Add Expense");

    expect(router.getPathname()).toBe("/dashboard");
    expect(api.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "expense",
        amount: 45000,
        categoryId: "dining",
        accountId: "everyday",
        merchant: "Morning coffee",
      }),
    );
    expect(latestTransaction()).toMatchObject({ merchant: "Morning coffee", amount: 45000 });
  });

  it("stays open and shows the server's message when saving fails", async () => {
    api.createTransaction.mockRejectedValue(new ApiError(NETWORK_MESSAGE));
    const router = await renderRouter("src/app", { initialUrl: "/add-expense" });

    await typeAmount("99");
    await pressButton("Dining");
    await pressButton("Add Expense");

    expect(router.getPathname()).toBe("/add-expense");
    expect(screen.getByText(NETWORK_MESSAGE)).toBeTruthy();
    expect(latestTransaction().id).toBe("t-coffee"); // nothing added locally
  });

  it("does not save until an amount and a category are chosen", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/add-expense" });

    await pressButton("Add Expense"); // no amount, no category
    await typeAmount("100");
    await pressButton("Add Expense"); // amount but no category

    expect(api.createTransaction).not.toHaveBeenCalled();
    expect(router.getPathname()).toBe("/add-expense");
  });

  it("supports decimals entered on the keypad", async () => {
    await renderRouter("src/app", { initialUrl: "/add-expense" });

    await typeAmount("12");
    await press("Decimal point");
    await typeAmount("505"); // third decimal is ignored
    expect(screen.getByText("₹12.50")).toBeTruthy();

    await pressButton("Groceries");
    await pressButton("Add Expense");
    expect(latestTransaction()).toMatchObject({ amount: 1250, merchant: "Groceries" });
  });

  it("records income with an income category", async () => {
    await renderRouter("src/app", { initialUrl: "/add-expense" });

    await fireEvent.press(screen.getByRole("tab", { name: "Income" }));
    expect(screen.queryByRole("button", { name: "Dining" })).toBeNull();

    await typeAmount("30000");
    await pressButton("Freelance");
    await pressButton("Add Income");

    expect(latestTransaction()).toMatchObject({
      type: "income",
      amount: 3_000_000,
      categoryId: "freelance",
    });
  });

  it("records a transfer between accounts without a category", async () => {
    await renderRouter("src/app", { initialUrl: "/add-expense" });

    await fireEvent.press(screen.getByRole("tab", { name: "Transfer" }));
    expect(screen.queryByText("Category")).toBeNull();

    await typeAmount("2500");
    await pressButton("Add Transfer");

    expect(latestTransaction()).toMatchObject({
      type: "transfer",
      amount: 250000,
      accountId: "everyday",
      toAccountId: "savings",
      categoryId: undefined,
      merchant: "Transfer to Savings",
    });
  });
});

describe("Activity screen", () => {
  it("groups by day, searches and filters", async () => {
    await renderRouter("src/app", { initialUrl: "/activity" });

    expect(screen.getByText("Today")).toBeTruthy();
    expect(screen.getByText("Starbucks Coffee")).toBeTruthy();
    expect(screen.getByText("Salary")).toBeTruthy();
    expect(screen.getAllByText("+₹50,000").length).toBeGreaterThan(0);

    const search = screen.getByPlaceholderText("Search merchants, notes, amounts");
    await fireEvent.changeText(search, "starbucks");
    expect(screen.queryByText("Salary")).toBeNull();
    expect(screen.getByText("Starbucks Coffee")).toBeTruthy();

    await press("Clear search");
    await pressButton("Income");
    expect(screen.queryByText("Starbucks Coffee")).toBeNull();
    expect(screen.getByText("Salary")).toBeTruthy();

    await pressButton("Expenses");
    expect(screen.queryByText("Salary")).toBeNull();
    expect(screen.getByText("Starbucks Coffee")).toBeTruthy();
  });

  it("shows an empty state when nothing matches", async () => {
    await renderRouter("src/app", { initialUrl: "/activity" });

    await fireEvent.changeText(
      screen.getByPlaceholderText("Search merchants, notes, amounts"),
      "zzz-no-match",
    );
    expect(screen.getByText("No matching transactions")).toBeTruthy();
  });

  it("shows a newly added expense", async () => {
    await renderRouter("src/app", { initialUrl: "/activity" });

    await press("Add transaction");
    await typeAmount("99");
    await pressButton("Health");
    await fireEvent.changeText(screen.getByPlaceholderText("Add a note (optional)"), "Pharmacy");
    await pressButton("Add Expense");

    expect(screen.getByText("Pharmacy")).toBeTruthy();
    expect(screen.getByText("-₹99")).toBeTruthy();
  });

  it("shows a retry screen when the first load fails", async () => {
    useFinanceStore.setState({ status: "error", error: NETWORK_MESSAGE, transactions: [] });
    api.fetchCategories.mockResolvedValue([]);
    api.fetchAccounts.mockResolvedValue([]);
    api.fetchBudgets.mockResolvedValue([]);
    api.fetchAllTransactions.mockResolvedValue([makeTransaction({ merchant: "Loaded later" })]);

    await renderRouter("src/app", { initialUrl: "/activity" });
    expect(screen.getByText(NETWORK_MESSAGE)).toBeTruthy();

    await pressButton("Try again");
    expect(screen.getByText("Loaded later")).toBeTruthy();
  });
});

const NETWORK_MESSAGE = "Can't reach the server. Check your internet connection and try again.";
