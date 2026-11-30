import {
  budgetHealth,
  buildBudgetOverview,
  canGoToNextMonth,
  categoriesWithoutBudget,
  getMonthWindow,
  limitToInput,
  parseLimitInput,
  shiftMonth,
} from "@/features/budgets/budget-logic";
import type { Budget } from "@/types/finance";
import { makeTransaction, testCategories } from "@/test-utils/fixtures";

// Wednesday 20 Nov 2026, 15:00 → 11 days left including today (20..30).
const NOW = new Date(2026, 10, 20, 15, 0);
const at = (month: number, day: number) => new Date(2026, month, day, 12).toISOString();

const budgets: Budget[] = [
  { id: "b-dining", categoryId: "dining", limit: 1_000_000 }, // ₹10,000
  { id: "b-groceries", categoryId: "groceries", limit: 500_000 }, // ₹5,000
];

describe("getMonthWindow", () => {
  it("ends the current month today and counts days left including today", () => {
    const window = getMonthWindow(NOW, NOW);
    expect(window.label).toBe("November 2026");
    expect(window.isCurrentMonth).toBe(true);
    expect(window.daysLeft).toBe(11);
    expect(window.end).toEqual(new Date(2026, 10, 20, 23, 59, 59, 999));
  });

  it("covers the whole of a past month", () => {
    const window = getMonthWindow(new Date(2026, 9, 5), NOW);
    expect(window.label).toBe("October 2026");
    expect(window.isCurrentMonth).toBe(false);
    expect(window.daysLeft).toBe(0);
    expect(window.end).toEqual(new Date(2026, 9, 31, 23, 59, 59, 999));
  });
});

describe("budgetHealth", () => {
  it.each([
    [0, "ok"],
    [7_999, "ok"],
    [8_000, "warning"], // 80%
    [10_000, "warning"], // exactly at the limit
    [10_001, "over"],
  ] as const)("spent %p of 10000 → %p", (spent, health) => {
    expect(budgetHealth(spent, 10_000)).toBe(health);
  });
});

describe("buildBudgetOverview", () => {
  const transactions = [
    makeTransaction({ categoryId: "dining", amount: 300_000, date: at(10, 3) }),
    makeTransaction({ categoryId: "groceries", amount: 450_000, date: at(10, 10) }),
    makeTransaction({ categoryId: "groceries", amount: 100_000, date: at(10, 18) }),
    makeTransaction({ categoryId: "dining", amount: 999_999, date: at(9, 28) }), // October
    makeTransaction({ type: "income", categoryId: "salary", amount: 5_000_000, date: at(10, 1) }),
  ];

  it("totals this month's spending per budget, worst first", () => {
    const overview = buildBudgetOverview(budgets, transactions, testCategories, NOW, NOW);

    expect(overview.lines.map((l) => [l.category?.name, l.spent, l.remaining, l.health])).toEqual([
      ["Groceries", 550_000, -50_000, "over"],
      ["Dining", 300_000, 700_000, "ok"],
    ]);
    expect(overview.totalLimit).toBe(1_500_000);
    expect(overview.totalSpent).toBe(850_000);
    expect(overview.totalRemaining).toBe(650_000);
    // ₹6,500 left over 11 days → ₹590.90 a day (rounded down to whole paise).
    expect(overview.safePerDay).toBe(59_090);
  });

  it("shows a past month in full, without a daily allowance", () => {
    const overview = buildBudgetOverview(
      budgets, transactions, testCategories, new Date(2026, 9, 1), NOW,
    );
    expect(overview.lines[0]).toMatchObject({ spent: 999_999 });
    expect(overview.safePerDay).toBeNull();
  });

  it("has no daily allowance once the total is used up", () => {
    const overspent = [makeTransaction({ categoryId: "dining", amount: 2_000_000, date: at(10, 5) })];
    expect(buildBudgetOverview(budgets, overspent, testCategories, NOW, NOW).safePerDay).toBeNull();
  });
});

describe("helpers", () => {
  it("lists expense categories that have no budget yet", () => {
    expect(categoriesWithoutBudget(testCategories, budgets).map((c) => c.id)).toEqual(["health"]);
  });

  it("moves between months but never into the future", () => {
    expect(shiftMonth(NOW, -1)).toEqual(new Date(2026, 9, 1));
    expect(canGoToNextMonth(new Date(2026, 9, 1), NOW)).toBe(true);
    expect(canGoToNextMonth(NOW, NOW)).toBe(false);
  });

  it.each([
    ["20000", { paise: 2_000_000 }],
    ["₹20,000", { paise: 2_000_000 }],
    ["1500.5", { paise: 150_050 }],
    ["", { error: "Please enter a monthly limit." }],
    ["0", { error: "The amount must be more than ₹0." }],
    ["12.345", { error: "Enter an amount like 20000 or 1500.50." }],
    ["abc", { error: "Enter an amount like 20000 or 1500.50." }],
    ["99999999", { error: "That amount is too large." }],
  ])("parseLimitInput(%p)", (text, expected) => {
    expect(parseLimitInput(text)).toEqual(expected);
  });

  it("formats a stored limit for editing", () => {
    expect(limitToInput(2_000_000)).toBe("20000");
    expect(limitToInput(150_050)).toBe("1500.50");
  });
});
