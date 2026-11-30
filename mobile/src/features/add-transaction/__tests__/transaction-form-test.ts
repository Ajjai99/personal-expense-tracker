import {
  buildNewTransaction,
  canSubmitTransaction,
  createInitialFormState,
  formatAccountLabel,
  formatSelectedDate,
  formStateFromTransaction,
  resolveTransactionDate,
  toUpdatePayload,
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

const initial = createInitialFormState(accounts, NOW);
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
      date: TODAY,
      note: "",
      isRecurring: false,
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
  const context = { categories, accounts, now: NOW };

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

  it("saves the recurring flag", () => {
    const state = run(
      ...keys("2200"),
      { type: "selectCategory", categoryId: "dining" },
      { type: "toggleRecurring" },
    );
    expect(buildNewTransaction(state, context).isRecurring).toBe(true);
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

  it("dates new entries on the chosen day at the current time", () => {
    expect(resolveTransactionDate(new Date(2026, 10, 27), NOW)).toEqual(
      new Date(2026, 10, 27, 14, 30, 15),
    );
  });

  it("keeps an edited entry's exact timestamp when the day is unchanged", () => {
    const original = new Date(2026, 9, 5, 8, 15, 0);
    expect(resolveTransactionDate(new Date(2026, 9, 5), NOW, original)).toEqual(original);
  });

  it("keeps an edited entry's time of day when it moves to another day", () => {
    const original = new Date(2026, 9, 5, 8, 15, 0);
    expect(resolveTransactionDate(new Date(2026, 9, 9), NOW, original)).toEqual(
      new Date(2026, 9, 9, 8, 15, 0),
    );
  });
});

describe("labels", () => {
  it("formats account labels", () => {
    expect(formatAccountLabel(accounts[0])).toBe("Everyday ··4021");
    expect(formatAccountLabel(accounts[1])).toBe("Savings");
    expect(formatAccountLabel(undefined)).toBe("");
  });

  it("formats the selected date", () => {
    expect(formatSelectedDate(TODAY, NOW)).toBe("Today, 29 Nov 2026");
    expect(formatSelectedDate(new Date(2026, 10, 28), NOW)).toBe("Yesterday, 28 Nov 2026");
    expect(formatSelectedDate(new Date(2026, 9, 2), NOW)).toBe("2 Oct 2026");
  });
});

describe("editing", () => {
  const base = {
    id: "t1",
    amount: 45_050,
    accountId: "everyday",
    date: new Date(2026, 9, 5, 8, 15).toISOString(),
    isRecurring: true,
  };

  it("pre-fills the form, showing a typed title in the Note field", () => {
    const state = formStateFromTransaction(
      { ...base, type: "expense", categoryId: "dining", merchant: "Team lunch" },
      accounts,
      categories,
    );
    expect(state).toEqual({
      type: "expense",
      amount: "450.50",
      categoryId: "dining",
      accountId: "everyday",
      toAccountId: "savings",
      date: new Date(2026, 9, 5),
      note: "Team lunch",
      isRecurring: true,
    });
  });

  it("leaves Note empty when the title is just the category name", () => {
    const state = formStateFromTransaction(
      { ...base, type: "income", categoryId: "salary", merchant: "Salary" },
      accounts,
      categories,
    );
    expect(state.note).toBe("");
  });

  it("round-trips: saving an untouched form changes nothing", () => {
    const original = { ...base, type: "expense" as const, categoryId: "dining", merchant: "Team lunch" };
    const saved = buildNewTransaction(formStateFromTransaction(original, accounts, categories), {
      categories,
      accounts,
      now: NOW,
      originalDate: new Date(original.date),
    });
    const { id: _id, ...unchanged } = original;
    expect(saved).toEqual({ ...unchanged, toAccountId: undefined, note: undefined });
  });

  it("sends null for cleared optional fields", () => {
    const payload = toUpdatePayload({
      type: "expense",
      amount: 100,
      categoryId: "dining",
      accountId: "everyday",
      merchant: "X",
      date: NOW.toISOString(),
      isRecurring: false,
    });
    expect(payload).toMatchObject({ toAccountId: null, note: null, categoryId: "dining" });
  });
});
