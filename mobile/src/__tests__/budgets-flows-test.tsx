import { Alert } from "react-native";
import { act, fireEvent, renderRouter, screen, testRouter } from "expo-router/testing-library";

import * as financeApi from "@/services/finance-api";
import { useFinanceStore } from "@/store/finance-store";
import { makeTransaction, signInWithData } from "@/test-utils/fixtures";

/** Budget Status screen, driven through the real routes with a mocked API. */

jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const api = jest.mocked(financeApi);

/** A date earlier in the current month (never in the future). */
function thisMonth(day: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()), 9).toISOString();
}

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  // Fixture budget: Dining ₹20,000/month. Spent ₹4,500 on Dining this month.
  signInWithData([makeTransaction({ categoryId: "dining", amount: 450_000, date: thisMonth(1) })]);
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => alertSpy.mockRestore());

const pressButton = (name: string | RegExp) => fireEvent.press(screen.getByRole("button", { name }));

async function pressAlertButton(text: string) {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as { text: string; onPress?: () => void }[];
  await act(async () => buttons.find((button) => button.text === text)?.onPress?.());
}

it("opens from the Dashboard card and shows this month's progress", async () => {
  const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

  await fireEvent.press(screen.getByLabelText(/^Budget status:/));
  expect(router.getPathname()).toBe("/budgets");

  expect(
    screen.getByLabelText("Dining: ₹4,500 of ₹20,000 spent, ₹15,500 left. On track."),
  ).toBeTruthy();
  expect(screen.getByText("On track · 23%")).toBeTruthy();
  expect(screen.getByText("Safe to spend")).toBeTruthy();
});

it("adds a budget for a category that doesn't have one, and stays on the screen", async () => {
  api.createBudget.mockImplementation(async (categoryId, limit) => ({
    id: "b-groceries",
    categoryId,
    limit,
  }));
  const router = await renderRouter("src/app", { initialUrl: "/budgets" });

  await pressButton("Add budget");
  // Dining already has a budget, so it isn't offered.
  expect(screen.queryByRole("button", { name: "Dining" })).toBeNull();

  await pressButton("Save budget");
  expect(screen.getByText("Choose a category for this budget.")).toBeTruthy();

  await pressButton("Groceries");
  await fireEvent.changeText(screen.getByLabelText("Monthly limit in rupees"), "₹5,000");
  await pressButton("Save budget");

  expect(api.createBudget).toHaveBeenCalledWith("groceries", 500_000);
  expect(router.getPathname()).toBe("/budgets");
  expect(screen.getByText("Budget added")).toBeTruthy();
  expect(screen.getByLabelText(/^Groceries: ₹0 of ₹5,000 spent/)).toBeTruthy();
});

it("rejects an invalid limit before calling the server", async () => {
  await renderRouter("src/app", { initialUrl: "/budgets" });

  await pressButton("Add budget");
  await pressButton("Groceries");
  await fireEvent.changeText(screen.getByLabelText("Monthly limit in rupees"), "0");
  await pressButton("Save budget");

  expect(screen.getByText("The amount must be more than ₹0.")).toBeTruthy();
  expect(api.createBudget).not.toHaveBeenCalled();
});

it("changes a limit and finishes on the Dashboard", async () => {
  api.updateBudget.mockImplementation(async (id, limit) => ({ id, categoryId: "dining", limit }));
  const router = await renderRouter("src/app", { initialUrl: "/dashboard" });

  await fireEvent.press(screen.getByLabelText(/^Budget status:/));
  await fireEvent.press(screen.getByLabelText(/^Dining:/));
  expect(screen.getByLabelText("Monthly limit in rupees").props.value).toBe("20000");

  await fireEvent.changeText(screen.getByLabelText("Monthly limit in rupees"), "4000");
  await pressButton("Save changes");

  expect(api.updateBudget).toHaveBeenCalledWith("budget-1", 400_000);
  expect(router.getPathname()).toBe("/dashboard");
  expect(screen.getByText("Budget updated")).toBeTruthy();
  expect(testRouter.canGoBack()).toBe(false);
  // ₹4,500 spent against ₹4,000 → no longer on track.
  expect(screen.getByLabelText("Budget status: 0 of 1 budgets on track")).toBeTruthy();
});

it("deletes a budget after confirmation and finishes on the Dashboard", async () => {
  api.deleteBudget.mockResolvedValue();
  await renderRouter("src/app", { initialUrl: "/budgets" });

  await fireEvent.press(screen.getByLabelText(/^Dining:/));
  await pressButton("Delete budget");
  await pressAlertButton("Delete");

  expect(api.deleteBudget).toHaveBeenCalledWith("budget-1");
  expect(screen.getByText("Dining budget deleted")).toBeTruthy();
  expect(useFinanceStore.getState().budgets).toEqual([]);
});

it("browses earlier months but not future ones", async () => {
  await renderRouter("src/app", { initialUrl: "/budgets" });
  const current = screen.getByRole("header", { name: /\d{4}$/ }).props.children;

  expect(screen.getByRole("button", { name: "Next month" }).props.accessibilityState).toEqual({
    disabled: true,
  });
  await pressButton("Previous month");

  expect(screen.queryByText(current)).toBeNull();
  // Last month had no Dining spending in this test.
  expect(screen.getByLabelText(/^Dining: ₹0 of ₹20,000 spent/)).toBeTruthy();
  expect(screen.queryByText("Safe to spend")).toBeNull();

  await pressButton("Next month");
  expect(screen.getByText(current)).toBeTruthy();
});

it("explains what budgets are when there are none", async () => {
  useFinanceStore.setState({ budgets: [] });
  await renderRouter("src/app", { initialUrl: "/budgets" });

  expect(screen.getByText("No budgets yet")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Add budget" })).toBeTruthy();
});
