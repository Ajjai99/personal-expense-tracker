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
  { id: "dining", name: "Dining", icon: "restaurant-outline", color: "#1" },
  { id: "health", name: "Health", icon: "heart-outline", color: "#2" },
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
  it("starts as an empty expense paid from the first account", () => {
    expect(initial).toEqual({
      amount: "",
      categoryId: undefined,
      accountId: "everyday",
      date: TODAY,
      note: "",
      isRecurring: false,
    });
  });

  it("builds the amount from key presses and clears it", () => {
    expect(run(...keys("450")).amount).toBe("450");
    expect(run(...keys("450"), { type: "clearAmount" }).amount).toBe("");
  });

  it("changes the category and the account", () => {
    const state = run(
      { type: "selectCategory", categoryId: "dining" },
      { type: "selectCategory", categoryId: "health" },
      { type: "setAccount", accountId: "cash" },
    );
    expect(state).toMatchObject({ categoryId: "health", accountId: "cash" });
  });
});

describe("canSubmitTransaction", () => {
  const check = (state: TransactionFormState) =>
    canSubmitTransaction(state, categories, accounts);

  it("needs an amount above zero and a category", () => {
    expect(check(initial)).toBe(false);
    expect(check(run(...keys("0")))).toBe(false);
    expect(check(run(...keys("100")))).toBe(false);
    expect(check(run(...keys("100"), { type: "selectCategory", categoryId: "dining" }))).toBe(true);
  });

  it("rejects a category or account that no longer exists", () => {
    const ready = run(...keys("100"), { type: "selectCategory", categoryId: "dining" });
    expect(check({ ...ready, categoryId: "deleted" })).toBe(false);
    expect(check({ ...ready, accountId: "closed" })).toBe(false);
  });
});

describe("buildNewTransaction", () => {
  const context = { categories, now: NOW };

  it("uses the note as the title and doesn't repeat it", () => {
    const state = run(
      ...keys("450"),
      { type: "selectCategory", categoryId: "dining" },
      { type: "setNote", note: "  Morning coffee " },
    );
    expect(buildNewTransaction(state, context)).toEqual({
      amount: 45000,
      categoryId: "dining",
      accountId: "everyday",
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
      { ...base, categoryId: "dining", merchant: "Team lunch" },
      categories,
    );
    expect(state).toEqual({
      amount: "450.50",
      categoryId: "dining",
      accountId: "everyday",
      date: new Date(2026, 9, 5),
      note: "Team lunch",
      isRecurring: true,
    });
  });

  it("leaves Note empty when the title is just the category name", () => {
    const state = formStateFromTransaction(
      { ...base, categoryId: "health", merchant: "Health" },
      categories,
    );
    expect(state.note).toBe("");
  });

  it("round-trips: saving an untouched form changes nothing", () => {
    const original = { ...base, categoryId: "dining", merchant: "Team lunch" };
    const saved = buildNewTransaction(formStateFromTransaction(original, categories), {
      categories,
      now: NOW,
      originalDate: new Date(original.date),
    });
    const { id: _id, ...unchanged } = original;
    expect(saved).toEqual({ ...unchanged, note: undefined });
  });

  it("sends null for a cleared note", () => {
    const payload = toUpdatePayload({
      amount: 100,
      categoryId: "dining",
      accountId: "everyday",
      merchant: "X",
      date: NOW.toISOString(),
      isRecurring: false,
    });
    expect(payload).toMatchObject({ note: null, categoryId: "dining" });
  });
});
