import {
  filterTransactions,
  groupByDay,
  matchesSearch,
} from "@/store/transaction-list";
import type { Category, Transaction } from "@/types/finance";
import { formatRelativeDay, formatTime } from "@/utils/date";

const NOW = new Date(2026, 10, 29, 14, 0);

const categories: Category[] = [
  { id: "dining", name: "Dining", icon: "restaurant-outline", color: "#1", kind: "expense" },
  { id: "salary", name: "Salary", icon: "briefcase-outline", color: "#2", kind: "income" },
];

function tx(id: string, overrides: Partial<Transaction>): Transaction {
  return {
    id,
    type: "expense",
    amount: 45000,
    categoryId: "dining",
    accountId: "everyday",
    merchant: "Starbucks Coffee",
    date: NOW.toISOString(),
    isRecurring: false,
    ...overrides,
  };
}

const transactions: Transaction[] = [
  tx("a", { merchant: "Starbucks Coffee", amount: 45000, date: new Date(2026, 10, 29, 10, 24).toISOString() }),
  tx("b", { merchant: "Metro Transit", amount: 220000, isRecurring: true, categoryId: undefined, date: new Date(2026, 10, 29, 9, 10).toISOString() }),
  tx("c", { merchant: "Swiggy", amount: 125000, note: "Team lunch", date: new Date(2026, 10, 28, 19, 45).toISOString() }),
  tx("d", { type: "transfer", merchant: "Transfer to Savings", amount: 3000000, categoryId: undefined, toAccountId: "savings", date: new Date(2026, 10, 28, 9).toISOString() }),
  tx("e", { type: "income", merchant: "Salary", amount: 5000000, categoryId: "salary", isRecurring: true, date: new Date(2026, 10, 22, 10).toISOString() }),
];

const ids = (list: Transaction[]) => list.map((t) => t.id);

describe("filterTransactions", () => {
  it("filters by type and recurring flag", () => {
    const run = (filter: "all" | "expense" | "income" | "recurring") =>
      ids(filterTransactions(transactions, categories, { query: "", filter }));

    expect(run("all")).toEqual(["a", "b", "c", "d", "e"]);
    expect(run("expense")).toEqual(["a", "b", "c"]);
    expect(run("income")).toEqual(["e"]);
    expect(run("recurring")).toEqual(["b", "e"]);
  });

  it("searches merchant, note and category name, case-insensitively", () => {
    const search = (query: string) =>
      ids(filterTransactions(transactions, categories, { query, filter: "all" }));

    expect(search("starbucks")).toEqual(["a"]);
    expect(search("team")).toEqual(["c"]);
    expect(search("DINING")).toEqual(["a", "c"]);
    expect(search("   ")).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("combines search with the active filter", () => {
    expect(
      ids(filterTransactions(transactions, categories, { query: "salary", filter: "expense" })),
    ).toEqual([]);
  });
});

describe("matchesSearch with amounts", () => {
  it("matches numeric queries against the rupee amount", () => {
    expect(matchesSearch(transactions[0], "450", "Dining")).toBe(true);
    expect(matchesSearch(transactions[2], "₹1,250", "Dining")).toBe(true);
    expect(matchesSearch(transactions[0], "999", "Dining")).toBe(false);
  });
});

describe("groupByDay", () => {
  it("creates one section per day with the net of income and expenses", () => {
    const sections = groupByDay(transactions, NOW);

    expect(sections.map((s) => [s.title, s.total, ids(s.data)])).toEqual([
      ["Today", -(45000 + 220000), ["a", "b"]],
      ["Yesterday", -125000, ["c", "d"]], // transfer does not change the total
      ["Sun, 22 Nov", 5000000, ["e"]],
    ]);
  });
});

describe("date labels", () => {
  it("formats times in 12-hour form", () => {
    expect(formatTime(new Date(2026, 0, 1, 0, 5))).toBe("12:05 AM");
    expect(formatTime(new Date(2026, 0, 1, 10, 24))).toBe("10:24 AM");
    expect(formatTime(new Date(2026, 0, 1, 12, 0))).toBe("12:00 PM");
    expect(formatTime(new Date(2026, 0, 1, 19, 45))).toBe("7:45 PM");
  });

  it("adds the year only for other years", () => {
    expect(formatRelativeDay(new Date(2025, 10, 22), NOW)).toBe("Sat, 22 Nov 2025");
  });
});
