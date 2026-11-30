import { Alert } from "react-native";
import { act, fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { ApiError } from "@/services/api-error";
import * as financeApi from "@/services/finance-api";
import { useFinanceStore } from "@/store/finance-store";
import { createdOnServer, makeTransaction, signInWithData } from "@/test-utils/fixtures";

/** Editing and deleting transactions from Activity, plus the recurring switch. */

jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const api = jest.mocked(financeApi);

// A ₹450 Dining expense paid this morning at 08:15, with a typed title.
const today = new Date();
const coffeeDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 8, 15);
const coffee = makeTransaction({
  id: "t-coffee",
  merchant: "Morning coffee",
  amount: 45_000,
  categoryId: "dining",
  date: coffeeDate.toISOString(),
});

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  signInWithData([coffee]);
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  // The server echoes the update back.
  api.updateTransaction.mockImplementation(async (id, changes) => ({
    ...coffee,
    ...(changes as object),
    id,
    categoryId: changes.categoryId ?? undefined,
    toAccountId: changes.toAccountId ?? undefined,
    note: changes.note ?? undefined,
  }));
  api.deleteTransaction.mockResolvedValue();
  api.createTransaction.mockImplementation(async (input) => createdOnServer(input));
});

afterEach(() => alertSpy.mockRestore());

const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const pressButton = (name: string | RegExp) => fireEvent.press(screen.getByRole("button", { name }));

async function confirmInAlert(text: string) {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as { text: string; onPress?: () => void }[];
  await act(async () => buttons.find((button) => button.text === text)?.onPress?.());
}

/** Opens Activity and taps the coffee row. */
async function openCoffeeFromActivity() {
  const router = await renderRouter("src/app", { initialUrl: "/activity" });
  await fireEvent.press(screen.getByLabelText(/^Morning coffee,/));
  return router;
}

it("opens a transaction pre-filled when tapped in Activity", async () => {
  const router = await openCoffeeFromActivity();

  expect(router.getPathname()).toBe("/transaction/t-coffee");
  expect(screen.getByText("Edit Expense")).toBeTruthy();
  expect(screen.getByText("₹450")).toBeTruthy();
  expect(screen.getByLabelText("Note").props.value).toBe("Morning coffee");
  expect(screen.getByRole("button", { name: "Dining" }).props.accessibilityState).toEqual({
    selected: true,
  });
  expect(screen.queryByRole("button", { name: "Scan Receipt" })).toBeNull();
});

it("saves amount, category and recurring changes, then returns to Activity", async () => {
  const router = await openCoffeeFromActivity();

  for (let i = 0; i < 3; i += 1) await press("Delete");
  for (const digit of "600") await press(digit);
  await pressButton("Groceries");
  await fireEvent(screen.getByLabelText("Recurring"), "valueChange", true);
  await pressButton("Save changes");

  expect(api.updateTransaction).toHaveBeenCalledWith("t-coffee", {
    type: "expense",
    amount: 60_000,
    categoryId: "groceries",
    accountId: "everyday",
    toAccountId: null,
    merchant: "Morning coffee",
    note: null,
    // Same day → the original timestamp is kept exactly.
    date: coffeeDate.toISOString(),
    isRecurring: true,
  });
  expect(router.getPathname()).toBe("/activity");
  expect(screen.getByText("Transaction updated")).toBeTruthy();
  // The row now reads: new category, new amount, and the recurring badge.
  expect(screen.getByLabelText(/^Morning coffee, Groceries · .+, -₹600, recurring$/)).toBeTruthy();
});

it("moves a transaction to an earlier date with the calendar, keeping its time", async () => {
  await openCoffeeFromActivity();

  await fireEvent.press(screen.getByRole("button", { name: /^Date:/ }));
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 10);
  // The native calendar reports the picked day as a timestamp.
  await fireEvent(screen.getByTestId("date-picker"), "onChange", {
    nativeEvent: { timestamp: lastMonth.getTime(), utcOffset: 0 },
  });
  await pressButton("Done");
  await pressButton("Save changes");

  const sent = api.updateTransaction.mock.calls[0][1];
  expect(sent.date).toBe(
    new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 10, 8, 15).toISOString(),
  );
});

it("deletes from the edit screen after confirmation and returns to Activity", async () => {
  const router = await openCoffeeFromActivity();

  await pressButton("Delete transaction");
  await confirmInAlert("Delete");

  expect(api.deleteTransaction).toHaveBeenCalledWith("t-coffee");
  expect(router.getPathname()).toBe("/activity");
  expect(screen.getByText("Transaction deleted")).toBeTruthy();
  expect(screen.queryByLabelText(/^Morning coffee,/)).toBeNull();
});

it("keeps the edit screen open with the server's message when saving fails", async () => {
  api.updateTransaction.mockRejectedValue(new ApiError("Category not found.", 422));
  const router = await openCoffeeFromActivity();

  await pressButton("Save changes");

  expect(screen.getByText("Category not found.")).toBeTruthy();
  expect(router.getPathname()).toBe("/transaction/t-coffee");
  expect(useFinanceStore.getState().transactions[0].amount).toBe(45_000);
});

it("explains when the transaction no longer exists", async () => {
  await renderRouter("src/app", { initialUrl: "/transaction/missing-id" });
  expect(screen.getByText("Transaction not found")).toBeTruthy();
});

it("can mark a new transaction as recurring when adding it", async () => {
  await renderRouter("src/app", { initialUrl: "/add-expense" });

  for (const digit of "2200") await press(digit);
  await pressButton("Dining");
  await fireEvent(screen.getByLabelText("Recurring"), "valueChange", true);
  await pressButton("Add Expense");

  expect(api.createTransaction).toHaveBeenCalledWith(
    expect.objectContaining({ amount: 220_000, isRecurring: true }),
  );
});
