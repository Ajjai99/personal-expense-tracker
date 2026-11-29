import type { Budget, Category, Paise, Transaction } from "@/types/finance";
import {
  addDays,
  endOfDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "@/utils/date";

/**
 * Pure functions that derive screen data from the raw transaction list.
 * Keep them free of React / store imports so they are easy to unit test.
 */

export type Period = "week" | "month" | "year";

const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = MONTHS_LONG.map((month) => month.slice(0, 3));
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ---------------------------------------------------------------------------
// Periods
// ---------------------------------------------------------------------------

export interface DateRange {
  start: Date;
  /** Inclusive upper bound. */
  end: Date;
}

export interface PeriodRange extends DateRange {
  /** The same elapsed span in the previous period, for "+9% vs October". */
  previous: DateRange;
  /** Upper-case label, e.g. "NOVEMBER". */
  title: string;
  /** e.g. "October", "last week". */
  comparisonLabel: string;
}

/** Shifts `date` back by `months` while keeping the time and clamping the day (31 Mar -> 28 Feb). */
function subtractMonthsClamped(date: Date, months: number): Date {
  const target = new Date(date);
  target.setDate(1);
  target.setMonth(target.getMonth() - months);
  const daysInTarget = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), daysInTarget));
  return target;
}

/**
 * Current period-to-date (through the end of today) and the matching span of the
 * previous period, so comparisons are like-for-like (1–29 Nov vs 1–29 Oct).
 */
export function getPeriodRange(period: Period, now: Date): PeriodRange {
  const end = endOfDay(now);

  switch (period) {
    case "week": {
      const start = startOfWeek(now);
      return {
        start,
        end,
        previous: { start: addDays(start, -7), end: addDays(end, -7) },
        title: "THIS WEEK",
        comparisonLabel: "last week",
      };
    }
    case "month": {
      const start = startOfMonth(now);
      const previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return {
        start,
        end,
        previous: { start: previousStart, end: subtractMonthsClamped(end, 1) },
        title: MONTHS_LONG[now.getMonth()].toUpperCase(),
        comparisonLabel: MONTHS_LONG[previousStart.getMonth()],
      };
    }
    case "year": {
      const start = startOfYear(now);
      return {
        start,
        end,
        previous: {
          start: new Date(now.getFullYear() - 1, 0, 1),
          end: subtractMonthsClamped(end, 12),
        },
        title: "YEAR TO DATE",
        comparisonLabel: "last year",
      };
    }
  }
}

export function isInRange(transaction: Transaction, range: DateRange): boolean {
  const time = new Date(transaction.date).getTime();
  return time >= range.start.getTime() && time <= range.end.getTime();
}

// ---------------------------------------------------------------------------
// Totals
// ---------------------------------------------------------------------------

export interface Totals {
  income: Paise;
  expenses: Paise;
  /** income - expenses. Transfers between own accounts are excluded. */
  net: Paise;
}

export function summarize(transactions: Transaction[], range: DateRange): Totals {
  let income = 0;
  let expenses = 0;

  for (const tx of transactions) {
    if (!isInRange(tx, range)) continue;
    if (tx.type === "income") income += tx.amount;
    else if (tx.type === "expense") expenses += tx.amount;
  }

  return { income, expenses, net: income - expenses };
}

/** Whole-number percent change, or null when there is no meaningful baseline. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

// ---------------------------------------------------------------------------
// Cash-flow chart
// ---------------------------------------------------------------------------

export interface SeriesPoint {
  label: string;
  value: Paise;
}

function formatDayMonth(date: Date) {
  return `${String(date.getDate()).padStart(2, "0")} ${MONTHS_SHORT[date.getMonth()]}`;
}

/** End-of-bucket timestamps (inclusive) and their labels, for the elapsed part of the period. */
function getBuckets(period: Period, range: DateRange): { end: Date; label: string }[] {
  const buckets: { end: Date; label: string }[] = [];
  const lastDay = startOfDay(range.end);

  if (period === "week") {
    for (let day = range.start; day <= lastDay; day = addDays(day, 1)) {
      buckets.push({ end: endOfDay(day), label: WEEKDAYS_SHORT[day.getDay()] });
    }
  } else if (period === "month") {
    // A point every 4 days (1, 5, 9, …) plus today.
    for (let day = range.start; day < lastDay; day = addDays(day, 4)) {
      buckets.push({ end: endOfDay(day), label: formatDayMonth(day) });
    }
    buckets.push({ end: endOfDay(lastDay), label: formatDayMonth(lastDay) });
  } else {
    for (let month = 0; month < lastDay.getMonth(); month += 1) {
      const monthEnd = new Date(lastDay.getFullYear(), month + 1, 0);
      buckets.push({ end: endOfDay(monthEnd), label: MONTHS_SHORT[month] });
    }
    buckets.push({ end: endOfDay(lastDay), label: MONTHS_SHORT[lastDay.getMonth()] });
  }

  return buckets;
}

/**
 * Running net cash flow (income - expenses) from the start of the period,
 * sampled at the end of each bucket. Always returns at least two points.
 */
export function buildCashFlowSeries(
  transactions: Transaction[],
  period: Period,
  range: DateRange,
): SeriesPoint[] {
  const inRange = transactions
    .filter((tx) => tx.type !== "transfer" && isInRange(tx, range))
    .map((tx) => ({
      time: new Date(tx.date).getTime(),
      delta: tx.type === "income" ? tx.amount : -tx.amount,
    }))
    .sort((a, b) => a.time - b.time);

  const points: SeriesPoint[] = [];
  let running = 0;
  let index = 0;

  for (const bucket of getBuckets(period, range)) {
    const bucketEnd = bucket.end.getTime();
    while (index < inRange.length && inRange[index].time <= bucketEnd) {
      running += inRange[index].delta;
      index += 1;
    }
    points.push({ label: bucket.label, value: running });
  }

  // A line needs two points: on the first day of a period, start from zero.
  if (points.length < 2) {
    points.unshift({ label: "Start", value: 0 });
  }

  return points;
}

// ---------------------------------------------------------------------------
// Category breakdown
// ---------------------------------------------------------------------------

export interface CategorySlice {
  id: string;
  name: string;
  color: string;
  amount: Paise;
  /** Whole-number percentages that always add up to exactly 100. */
  percentage: number;
}

export const OTHERS_SLICE_ID = "others";

/**
 * Rounds shares to whole percentages that sum to 100 (largest-remainder method),
 * so the legend never shows 99% or 101% in total.
 */
export function toWholePercentages(amounts: number[]): number[] {
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  if (total <= 0) return amounts.map(() => 0);

  const raw = amounts.map((amount) => (amount / total) * 100);
  const floored = raw.map(Math.floor);
  let remainder = 100 - floored.reduce((sum, value) => sum + value, 0);

  const byFraction = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);

  for (const { index } of byFraction) {
    if (remainder <= 0) break;
    floored[index] += 1;
    remainder -= 1;
  }

  return floored;
}

export function buildCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  range: DateRange,
  options: { maxSlices?: number; othersColor: string },
): { total: Paise; slices: CategorySlice[] } {
  const maxSlices = options.maxSlices ?? 4;
  const totals = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type !== "expense" || !isInRange(tx, range)) continue;
    const key = tx.categoryId ?? OTHERS_SLICE_ID;
    totals.set(key, (totals.get(key) ?? 0) + tx.amount);
  }

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);

  // Keep the top N named categories; fold the rest into "Others".
  const top = sorted.slice(0, maxSlices).filter(([id]) => id !== OTHERS_SLICE_ID);
  const othersAmount = sorted
    .filter(([id]) => !top.some(([topId]) => topId === id))
    .reduce((sum, [, amount]) => sum + amount, 0);

  const entries = top.map(([id, amount]) => {
    const category = categoryById.get(id);
    return {
      id,
      name: category?.name ?? "Unknown",
      color: category?.color ?? options.othersColor,
      amount,
    };
  });

  if (othersAmount > 0) {
    entries.push({
      id: OTHERS_SLICE_ID,
      name: "Others",
      color: options.othersColor,
      amount: othersAmount,
    });
  }

  const percentages = toWholePercentages(entries.map((entry) => entry.amount));
  const total = entries.reduce((sum, entry) => sum + entry.amount, 0);

  return {
    total,
    slices: entries.map((entry, index) => ({ ...entry, percentage: percentages[index] })),
  };
}

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------

export interface BudgetProgress {
  budget: Budget;
  spent: Paise;
  onTrack: boolean;
}

/** Spending against each monthly budget for the month containing `now`. */
export function getBudgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  now: Date,
): BudgetProgress[] {
  const range = { start: startOfMonth(now), end: endOfDay(now) };
  const spentByCategory = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type !== "expense" || !tx.categoryId || !isInRange(tx, range)) continue;
    spentByCategory.set(tx.categoryId, (spentByCategory.get(tx.categoryId) ?? 0) + tx.amount);
  }

  return budgets.map((budget) => {
    const spent = spentByCategory.get(budget.categoryId) ?? 0;
    return { budget, spent, onTrack: spent <= budget.limit };
  });
}
