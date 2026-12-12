import {
  buildCategoryBreakdown,
  getMonthlyLimitProgress,
  getPeriodRange,
  percentChange,
  toWholePercentages,
  totalSpent,
} from "@/store/selectors";
import type { Category, Transaction } from "@/types/finance";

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
  { id: "shopping", name: "Shopping", icon: "bag-handle-outline", color: "#3" },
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
