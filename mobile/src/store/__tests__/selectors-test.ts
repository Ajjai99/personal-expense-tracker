import {
  buildSpendingSeries,
  buildCategoryBreakdown,
  getBudgetProgress,
  getMonthlyLimitProgress,
  getPeriodRange,
  percentChange,
  toWholePercentages,
  totalSpent,
} from "@/store/selectors";
import type { Budget, Category, Transaction } from "@/types/finance";

// Sunday, 29 Nov 2026, 14:00 local time.
const NOW = new Date(2026, 10, 29, 14, 0);

let nextId = 0;
function tx(
  overrides: Partial<Transaction> & Pick<Transaction, "amount" | "date">,
): Transaction {
  nextId += 1;
  return {
    id: `t${nextId}`,
    accountId: "everyday",
    merchant: "Test",
    isRecurring: false,
    categoryId: "dining",
    ...overrides,
  };
}

const at = (month: number, day: number, hour = 12) =>
  new Date(2026, month, day, hour).toISOString();

const categories: Category[] = [
  { id: "housing", name: "Housing", icon: "home-outline", color: "#1" },
  { id: "dining", name: "Dining", icon: "restaurant-outline", color: "#2" },
  { id: "shopping", name: "Shopping", icon: "bag-outline", color: "#3" },
  { id: "groceries", name: "Groceries", icon: "cart-outline", color: "#4" },
  { id: "health", name: "Health", icon: "heart-outline", color: "#5" },
  { id: "transport", name: "Transport", icon: "bus-outline", color: "#6" },
];

describe("getPeriodRange", () => {
  it("starts the week on Monday and compares with the same span last week", () => {
    const range = getPeriodRange("week", NOW);
    expect(range.start).toEqual(new Date(2026, 10, 23));
    expect(range.end).toEqual(new Date(2026, 10, 29, 23, 59, 59, 999));
    expect(range.previous.start).toEqual(new Date(2026, 10, 16));
    expect(range.previous.end).toEqual(new Date(2026, 10, 22, 23, 59, 59, 999));
    expect(range.title).toBe("THIS WEEK");
  });

  it("compares month-to-date with the same days of the previous month", () => {
    const range = getPeriodRange("month", NOW);
    expect(range.start).toEqual(new Date(2026, 10, 1));
    expect(range.previous.start).toEqual(new Date(2026, 9, 1));
    expect(range.previous.end).toEqual(new Date(2026, 9, 29, 23, 59, 59, 999));
    expect(range.title).toBe("NOVEMBER");
    expect(range.comparisonLabel).toBe("October");
  });

  it("clamps the comparison day when the previous month is shorter", () => {
    const range = getPeriodRange("month", new Date(2026, 2, 31, 9));
    expect(range.previous.end).toEqual(new Date(2026, 1, 28, 23, 59, 59, 999));
  });

  it("handles January by comparing with December of the previous year", () => {
    const range = getPeriodRange("month", new Date(2027, 0, 10));
    expect(range.previous.start).toEqual(new Date(2026, 11, 1));
    expect(range.comparisonLabel).toBe("December");
  });

  it("compares year-to-date with the same date last year", () => {
    const range = getPeriodRange("year", NOW);
    expect(range.start).toEqual(new Date(2026, 0, 1));
    expect(range.previous.start).toEqual(new Date(2025, 0, 1));
    expect(range.previous.end).toEqual(new Date(2025, 10, 29, 23, 59, 59, 999));
  });
});

describe("totalSpent", () => {
  it("sums the spending in range", () => {
    const transactions = [
      tx({ amount: 450_00, date: at(10, 28) }),
      tx({ amount: 1_250_50, date: at(10, 29, 20) }), // later today: included
      tx({ amount: 999_00, date: at(9, 31) }), // previous month
    ];

    expect(totalSpent(transactions, getPeriodRange("month", NOW))).toBe(1_700_50);
  });
});

describe("getMonthlyLimitProgress", () => {
  const transactions = [
    tx({ amount: 6_000_00, date: at(10, 3) }),
    tx({ amount: 9_000_00, date: at(9, 20) }), // last month: not counted
  ];

  it("compares this month's spending with the limit", () => {
    expect(getMonthlyLimitProgress(10_000_00, transactions, NOW)).toEqual({
      limit: 10_000_00,
      spent: 6_000_00,
      remaining: 4_000_00,
      ratio: 0.6,
    });
  });

  it("goes negative once the limit is exceeded", () => {
    expect(getMonthlyLimitProgress(5_000_00, transactions, NOW)).toMatchObject({
      remaining: -1_000_00,
      ratio: 1.2,
    });
  });

  it("is null without a limit", () => {
    expect(getMonthlyLimitProgress(null, transactions, NOW)).toBeNull();
  });
});

describe("percentChange", () => {
  it("returns whole-number change", () => {
    expect(percentChange(109, 100)).toBe(9);
    expect(percentChange(50, 100)).toBe(-50);
  });

  it("returns null without a baseline", () => {
    expect(percentChange(100, 0)).toBeNull();
  });

  it("measures against the size of a negative baseline", () => {
    expect(percentChange(-50, -100)).toBe(50);
  });
});

describe("toWholePercentages", () => {
  it("always sums to exactly 100", () => {
    expect(toWholePercentages([1, 1, 1])).toEqual([34, 33, 33]);
    const shares = toWholePercentages([123, 456, 789, 1011, 1213]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("returns zeros when there is nothing to split", () => {
    expect(toWholePercentages([0, 0])).toEqual([0, 0]);
    expect(toWholePercentages([])).toEqual([]);
  });
});

describe("buildCategoryBreakdown", () => {
  const range = getPeriodRange("month", NOW);

  it("keeps the top categories, folds the rest into Others, and sums to 100%", () => {
    const transactions = [
      tx({ amount: 400, categoryId: "housing", date: at(10, 3) }),
      tx({ amount: 180, categoryId: "dining", date: at(10, 4) }),
      tx({ amount: 140, categoryId: "shopping", date: at(10, 5) }),
      tx({ amount: 120, categoryId: "groceries", date: at(10, 6) }),
      tx({ amount: 100, categoryId: "health", date: at(10, 7) }),
      tx({ amount: 60, categoryId: "transport", date: at(10, 8) }),
    ];

    const { total, slices } = buildCategoryBreakdown(transactions, categories, range, {
      othersColor: "#others",
    });

    expect(total).toBe(1000);
    expect(slices.map((slice) => [slice.name, slice.percentage])).toEqual([
      ["Housing", 40],
      ["Dining", 18],
      ["Shopping", 14],
      ["Groceries", 12],
      ["Others", 16],
    ]);
    expect(slices[4].color).toBe("#others");
  });

  it("is empty when nothing was spent", () => {
    expect(
      buildCategoryBreakdown([], categories, range, { othersColor: "#o" }),
    ).toEqual({ total: 0, slices: [] });
  });
});

describe("buildSpendingSeries", () => {
  it("sums spending per 4-day slice of the month", () => {
    const range = getPeriodRange("month", NOW);
    const transactions = [
      tx({ amount: 300, date: at(10, 6) }),
      tx({ amount: 100, date: at(10, 8, 23) }),
      tx({ amount: 200, date: at(10, 29, 21) }), // later today
      tx({ amount: 5000, date: at(9, 30) }), // previous month
    ];

    const series = buildSpendingSeries(transactions, "month", range);

    expect(series).toEqual([
      { label: "1–4 Nov", value: 0 },
      { label: "5–8 Nov", value: 400 },
      { label: "9–12 Nov", value: 0 },
      { label: "13–16 Nov", value: 0 },
      { label: "17–20 Nov", value: 0 },
      { label: "21–24 Nov", value: 0 },
      { label: "25–28 Nov", value: 0 },
      { label: "29 Nov", value: 200 }, // the last slice stops at today
    ]);
  });

  it("has one point per elapsed day of the week", () => {
    const series = buildSpendingSeries(
      [tx({ amount: 550, date: at(10, 28, 19) })],
      "week",
      getPeriodRange("week", NOW),
    );
    expect(series.map((point) => point.label)).toEqual([
      "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun",
    ]);
    expect(series.map((point) => point.value)).toEqual([0, 0, 0, 0, 0, 550, 0]);
  });

  it("has one point per month of the year so far", () => {
    const series = buildSpendingSeries(
      [
        tx({ amount: 100, date: at(0, 15) }),
        tx({ amount: 250, date: at(10, 3) }),
      ],
      "year",
      getPeriodRange("year", NOW),
    );
    expect(series).toHaveLength(11);
    expect(series[0]).toEqual({ label: "Jan", value: 100 });
    expect(series[10]).toEqual({ label: "Nov", value: 250 });
  });

  it("returns at least two points on the first day of a period", () => {
    const firstOfMonth = new Date(2026, 10, 1, 9);
    const series = buildSpendingSeries(
      [tx({ amount: 500, date: new Date(2026, 10, 1, 8).toISOString() })],
      "month",
      getPeriodRange("month", firstOfMonth),
    );
    expect(series).toEqual([
      { label: "Start", value: 0 },
      { label: "1 Nov", value: 500 },
    ]);
  });
});

describe("getBudgetProgress", () => {
  it("counts only this month's expenses against each budget", () => {
    const budgets: Budget[] = [
      { id: "b1", categoryId: "dining", limit: 1000 },
      { id: "b2", categoryId: "shopping", limit: 500 },
    ];
    const transactions = [
      tx({ amount: 900, categoryId: "dining", date: at(10, 10) }),
      tx({ amount: 5000, categoryId: "dining", date: at(9, 10) }), // last month
      tx({ amount: 600, categoryId: "shopping", date: at(10, 12) }),
    ];

    const progress = getBudgetProgress(budgets, transactions, NOW);
    expect(progress.map((item) => [item.budget.id, item.spent, item.onTrack])).toEqual([
      ["b1", 900, true],
      ["b2", 600, false],
    ]);
  });
});
