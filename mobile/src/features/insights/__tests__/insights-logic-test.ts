import {
  biggestCategoryChanges,
  busiestWeekday,
  compareWithLastMonth,
  hasRecentSpending,
  monthlyTrend,
  recurringPayments,
  savingsRate,
  spendingPace,
  topCategories,
  topMerchants,
} from "@/features/insights/insights-logic";
import { makeTransaction, testCategories } from "@/test-utils/fixtures";
import type { Transaction } from "@/types/finance";
import { formatCompactMoney } from "@/utils/format";

// Friday 20 Nov 2026, 15:00 → 20 days elapsed of 30.
const NOW = new Date(2026, 10, 20, 15, 0);
const at = (month: number, day: number, hour = 12) => new Date(2026, month, day, hour).toISOString();

const expense = (overrides: Partial<Transaction>) => makeTransaction({ type: "expense", ...overrides });

const transactions: Transaction[] = [
  // This month (1–20 Nov)
  expense({ merchant: "Rent", categoryId: "health", amount: 2_000_000, isRecurring: true, date: at(10, 3) }),
  expense({ merchant: "Swiggy", categoryId: "dining", amount: 60_000, date: at(10, 7) }),
  expense({ merchant: "swiggy ", categoryId: "dining", amount: 40_000, date: at(10, 14) }),
  expense({ merchant: "Reliance Fresh", categoryId: "groceries", amount: 300_000, date: at(10, 15) }),
  makeTransaction({ type: "income", categoryId: "salary", merchant: "Salary", amount: 5_000_000, date: at(10, 1) }),
  // Last month, within 1–20 Oct (comparable) and after 20 Oct (not comparable)
  expense({ merchant: "Swiggy", categoryId: "dining", amount: 400_000, date: at(9, 10) }),
  expense({ merchant: "Reliance Fresh", categoryId: "groceries", amount: 100_000, date: at(9, 12) }),
  expense({ merchant: "Big dinner", categoryId: "dining", amount: 999_999, date: at(9, 25) }),
  // June, for the trend
  expense({ merchant: "Amazon", categoryId: "groceries", amount: 150_000, date: at(5, 8) }),
];

describe("compareWithLastMonth", () => {
  it("compares the same days of each month (1st–20th)", () => {
    expect(compareWithLastMonth(transactions, NOW)).toEqual({
      spent: 2_400_000,
      previousSpent: 500_000,
      change: 380,
      previousLabel: "October",
    });
  });
});

describe("biggestCategoryChanges", () => {
  it("ranks categories by how much their spending moved", () => {
    const changes = biggestCategoryChanges(transactions, testCategories, NOW);
    expect(changes.map((c) => [c.category.name, c.difference, c.change])).toEqual([
      ["Health", 2_000_000, null], // nothing last month → no percentage
      ["Dining", -300_000, -75],
      ["Groceries", 200_000, 200],
    ]);
  });
});

describe("top lists", () => {
  it("lists this month's categories by spend with their share", () => {
    const top = topCategories(transactions, testCategories, NOW);
    expect(top.map((t) => [t.category.name, t.spent])).toEqual([
      ["Health", 2_000_000],
      ["Groceries", 300_000],
      ["Dining", 100_000],
    ]);
    expect(top[0].share).toBeCloseTo(2_000_000 / 2_400_000);
  });

  it("groups merchants case-insensitively and counts visits", () => {
    expect(topMerchants(transactions, NOW)).toEqual([
      { merchant: "Rent", spent: 2_000_000, count: 1 },
      { merchant: "Reliance Fresh", spent: 300_000, count: 1 },
      { merchant: "Swiggy", spent: 100_000, count: 2 },
    ]);
  });
});

describe("spendingPace", () => {
  it("projects everyday spending forward but counts recurring payments once", () => {
    const pace = spendingPace(transactions, NOW);
    expect(pace).toMatchObject({ spentSoFar: 2_400_000, daysElapsed: 20, daysInMonth: 30 });
    expect(pace.dailyAverage).toBe(120_000);
    // Rent ₹20,000 once + ₹4,000 everyday ÷ 20 days × 30 days = ₹26,000.
    expect(pace.projected).toBe(2_600_000);
  });
});

describe("busiestWeekday", () => {
  // November 2026: the 2nd is a Monday, the 7th and 14th are Saturdays.
  const week = [
    expense({ amount: 100_000, date: at(10, 7) }), // Saturday
    expense({ amount: 100_000, date: at(10, 14) }), // Saturday
    expense({ amount: 50_000, date: at(10, 2) }), // Monday
    expense({ amount: 50_000, date: at(10, 3) }), // Tuesday
  ];

  it("needs at least five everyday expenses before claiming a pattern", () => {
    expect(busiestWeekday(week, NOW)).toBeNull();
  });

  it("finds the day with the most everyday spending, ignoring recurring ones", () => {
    const enough = [
      ...week,
      expense({ amount: 50_000, date: at(10, 4) }), // Wednesday
      expense({ amount: 9_000_000, isRecurring: true, date: at(10, 2) }), // rent on a Monday
    ];
    expect(busiestWeekday(enough, NOW)).toEqual({ weekday: "Saturday", share: 200_000 / 350_000 });
  });
});

describe("savingsRate", () => {
  it("uses recorded income this month", () => {
    const rate = savingsRate(transactions, NOW, null)!;
    expect(rate.usesExpectedIncome).toBe(false);
    expect(rate.rate).toBeCloseTo((5_000_000 - 2_400_000) / 5_000_000);
  });

  it("falls back to the profile income when none is recorded yet", () => {
    const noIncome = transactions.filter((tx) => tx.type !== "income");
    const rate = savingsRate(noIncome, NOW, 4_000_000)!;
    expect(rate).toMatchObject({ income: 4_000_000, usesExpectedIncome: true });
    expect(rate.rate).toBeCloseTo(0.4);
  });

  it("is unknown without any income", () => {
    expect(savingsRate(transactions.filter((tx) => tx.type !== "income"), NOW, null)).toBeNull();
  });
});

describe("recurringPayments", () => {
  it("lists recent recurring expenses, latest amount per merchant", () => {
    const withOld = [
      ...transactions,
      expense({ merchant: "Rent", amount: 1_800_000, isRecurring: true, date: at(9, 3) }),
      expense({ merchant: "Gym", amount: 150_000, isRecurring: true, date: at(7, 1) }), // too old
    ];
    expect(recurringPayments(withOld, testCategories, NOW).map((r) => [r.merchant, r.amount])).toEqual([
      ["Rent", 2_000_000],
    ]);
  });
});

describe("monthlyTrend", () => {
  it("totals the last six months, oldest first", () => {
    const trend = monthlyTrend(transactions, NOW);
    expect(trend.map((m) => m.label)).toEqual(["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]);
    expect(trend.map((m) => m.spent)).toEqual([150_000, 0, 0, 0, 1_499_999, 2_400_000]);
    expect(trend.at(-1)?.isCurrent).toBe(true);
  });

  it("knows when there's nothing to analyse", () => {
    expect(hasRecentSpending(transactions, NOW)).toBe(true);
    expect(hasRecentSpending([], NOW)).toBe(false);
  });
});

describe("formatCompactMoney", () => {
  it.each([
    [85_000, "₹850"],
    [120_000, "₹1.2k"],
    [4_500_000, "₹45k"],
    [15_000_000, "₹1.5L"],
    [230_000_000, "₹23L"],
    [2_300_000_000, "₹2.3Cr"],
    [-120_000, "-₹1.2k"],
  ])("%p → %p", (paise, text) => {
    expect(formatCompactMoney(paise)).toBe(text);
  });
});
