import {
  buildDateOptions,
  buildNewTransaction,
  canSubmitTransaction,
  createInitialFormState,
  formatAccountLabel,
  formatSelectedDate,
  resolveTransactionDate,
  transactionFormReducer,
  type TransactionFormAction,
  type TransactionFormState,
} from "@/features/add-transaction/transaction-form";
import type { Account, Category } from "@/types/finance";

const categories: Category[] = [
  { id: "dining", name: "Dining", icon: "restaurant-outline", color: "#1", kind: "expense" },
  { id: "salary", name: "Salary", icon: "briefcase-outline", color: "#2", kind: "income" },
];
const accounts: Account[] = [
  { id: "everyday", name: "Everyday", mask: "4021" },
  { id: "savings", name: "Savings" },
  { id: "cash", name: "Cash" },
];

const TODAY = new Date(2026, 10, 29);
const NOW = new Date(2026, 10, 29, 14, 30, 15);

const initial = createInitialFormState(accounts);
const run = (...actions: TransactionFormAction[]) =>
  actions.reduce(transactionFormReducer, initial);
const keys = (digits: string): TransactionFormAction[] =>
  [...digits].map((key) => ({ type: "pressKey", key }) as TransactionFormAction);

describe("transactionFormReducer", () => {
  it("starts as an empty expense from the first account to the second", () => {
    expect(initial).toEqual({
      type: "expense",
      amount: "",
      categoryId: undefined,
      accountId: "everyday",
      toAccountId: "savings",
      daysAgo: 0,
      note: "",
    });
  });

  it("builds the amount from key presses and clears it", () => {
    expect(run(...keys("450")).amount).toBe("450");
    expect(run(...keys("450"), { type: "clearAmount" }).amount).toBe("");
  });

  it("drops a category that doesn't fit the new type", () => {
    const state = run(
      { type: "selectCategory", categoryId: "dining" },
      { type: "setType", value: "income", categories },
    );
    expect(state.categoryId).toBeUndefined();
  });

  it("keeps a category that still fits", () => {
    const state = run(
      { type: "selectCategory", categoryId: "dining" },
      { type: "setType", value: "expense", categories },
    );
    expect(state.categoryId).toBe("dining");
  });

  it("swaps accounts when the source is set to the current destination", () => {
    const state = run({ type: "setAccount", accountId: "savings" });
    expect(state).toMatchObject({ accountId: "savings", toAccountId: "everyday" });
  });
});

describe("canSubmitTransaction", () => {
  const check = (state: TransactionFormState) =>
    canSubmitTransaction(state, categories, accounts);

  it("needs an amount above zero and a matching category", () => {
    expect(check(initial)).toBe(false);
    expect(check(run(...keys("0")))).toBe(false);
    expect(check(run(...keys("100")))).toBe(false);
    expect(check(run(...keys("100"), { type: "selectCategory", categoryId: "dining" }))).toBe(true);
  });

  it("rejects a category of the wrong kind", () => {
    expect(check(run(...keys("100"), { type: "selectCategory", categoryId: "salary" }))).toBe(false);
  });

  it("allows transfers without a category but with two different accounts", () => {
    const transfer = run({ type: "setType", value: "transfer", categories }, ...keys("100"));
    expect(check(transfer)).toBe(true);
    expect(check({ ...transfer, toAccountId: transfer.accountId })).toBe(false);
  });
});

describe("buildNewTransaction", () => {
  const context = { categories, accounts, today: TODAY, now: NOW };

  it("uses the note as the title and doesn't repeat it", () => {
    const state = run(
      ...keys("450"),
      { type: "selectCategory", categoryId: "dining" },
      { type: "setNote", note: "  Morning coffee " },
    );
    expect(buildNewTransaction(state, context)).toEqual({
      type: "expense",
      amount: 45000,
      categoryId: "dining",
      accountId: "everyday",
      toAccountId: undefined,
      merchant: "Morning coffee",
      note: undefined,
      date: new Date(2026, 10, 29, 14, 30, 15).toISOString(),
      isRecurring: false,
    });
  });

  it("falls back to the category name without a note", () => {
    const state = run(...keys("99"), { type: "selectCategory", categoryId: "dining" });
    expect(buildNewTransaction(state, context).merchant).toBe("Dining");
  });

  it("titles transfers by destination and omits the category", () => {
    const state = run(
      { type: "selectCategory", categoryId: "dining" },
      { type: "setType", value: "transfer", categories },
      ...keys("2500"),
    );
    expect(buildNewTransaction(state, context)).toMatchObject({
      type: "transfer",
      categoryId: undefined,
      toAccountId: "savings",
      merchant: "Transfer to Savings",
    });
  });

  it("dates past entries on the chosen day at the current time", () => {
    expect(resolveTransactionDate(TODAY, 2, NOW)).toEqual(new Date(2026, 10, 27, 14, 30, 15));
  });
});

describe("labels", () => {
  it("formats account labels", () => {
    expect(formatAccountLabel(accounts[0])).toBe("Everyday ··4021");
    expect(formatAccountLabel(accounts[1])).toBe("Savings");
    expect(formatAccountLabel(undefined)).toBe("");
  });

  it("formats the selected date", () => {
    expect(formatSelectedDate(TODAY, 0)).toBe("Today, 29 Nov 2026");
    expect(formatSelectedDate(TODAY, 1)).toBe("28 Nov 2026");
  });

  it("offers today, yesterday and five more days", () => {
    const options = buildDateOptions(TODAY);
    expect(options).toHaveLength(7);
    expect(options.slice(0, 3).map((o) => o.label)).toEqual(["Today", "Yesterday", "Fri, 27 Nov"]);
    expect(options[6]).toEqual({ value: "6", label: "Mon, 23 Nov", description: "23 Nov 2026" });
  });
});
