import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { ApiError } from "@/services/api-error";
import * as financeApi from "@/services/finance-api";
import { useFinanceStore } from "@/store/finance-store";
import { createdOnServer, makeTransaction, signInWithData } from "@/test-utils/fixtures";
import { formatMonthYear } from "@/utils/date";

/**
 * Integration tests that render the real route tree in `src/app` and drive it
 * the way a user would. The API layer is mocked; its own behaviour is unit tested.
 *
 * Note: in @testing-library/react-native v14 every fireEvent call is async.
 */

jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const api = jest.mocked(financeApi);

/**
 * `days` days ago, but never before the 1st of this month: the Transactions
 * tab opens on the current month.
 */
function daysAgoThisMonth(days: number) {
  const now = new Date();
  const date = new Date(now.getTime() - days * 86_400_000);
  return (date.getMonth() === now.getMonth() ? date : new Date(now.getFullYear(), now.getMonth(), 1, 0, 30))
    .toISOString();
}

beforeEach(() => {
  jest.clearAllMocks();
  signInWithData([
    makeTransaction({ id: "t-coffee", merchant: "Starbucks Coffee" }),
    makeTransaction({
      id: "t-rent",
      amount: 5_000_000,
      categoryId: "groceries",
      merchant: "Rent",
      isRecurring: true,
      date: daysAgoThisMonth(3),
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

  it("only records expenses: there is no income or transfer option", async () => {
    await renderRouter("src/app", { initialUrl: "/add-expense" });

    expect(screen.queryByRole("tab", { name: "Income" })).toBeNull();
    expect(screen.queryByRole("tab", { name: "Transfer" })).toBeNull();

    await typeAmount("2500");
    await pressButton("Health");
    await pressButton("Add Expense");

    const saved = latestTransaction();
    expect(saved).toMatchObject({ amount: 250000, categoryId: "health", accountId: "everyday" });
    expect(saved).not.toHaveProperty("type");
    expect(saved).not.toHaveProperty("toAccountId");
  });
});

describe("Activity screen", () => {
  it("groups by day, searches and filters", async () => {
    await renderRouter("src/app", { initialUrl: "/activity" });

    expect(screen.getByText("Today")).toBeTruthy();
    expect(screen.getByText("Starbucks Coffee")).toBeTruthy();
    expect(screen.getByText("Rent")).toBeTruthy();
    // Amounts are spending, shown without a sign.
    expect(screen.getAllByText("₹50,000").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Income" })).toBeNull();

    const search = screen.getByPlaceholderText("Search merchants, notes, amounts");
    await fireEvent.changeText(search, "starbucks");
    expect(screen.queryByText("Rent")).toBeNull();
    expect(screen.getByText("Starbucks Coffee")).toBeTruthy();

    await press("Clear search");
    await pressButton("Recurring");
    expect(screen.queryByText("Starbucks Coffee")).toBeNull();
    expect(screen.getByText("Rent")).toBeTruthy();

    await pressButton("All");
    expect(screen.getByText("Starbucks Coffee")).toBeTruthy();
  });

  it("shows one month at a time, picked from the month button", async () => {
    const lastMonth = new Date();
    lastMonth.setDate(1);
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    signInWithData([
      makeTransaction({ id: "t-now", merchant: "Starbucks Coffee" }),
      makeTransaction({
        id: "t-old",
        merchant: "Old Bookshop",
        date: new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 12, 10).toISOString(),
      }),
    ]);
    await renderRouter("src/app", { initialUrl: "/activity" });

    expect(screen.getByText("Starbucks Coffee")).toBeTruthy();
    expect(screen.queryByText("Old Bookshop")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Choose month/ }));
    await fireEvent.press(screen.getByText(formatMonthYear(lastMonth)));

    expect(screen.getByText("Old Bookshop")).toBeTruthy();
    expect(screen.queryByText("Starbucks Coffee")).toBeNull();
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
    expect(screen.getAllByText("₹99").length).toBeGreaterThan(0);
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
