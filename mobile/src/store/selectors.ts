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

/** Total spent in the range. Every transaction is an expense. */
export function totalSpent(transactions: Transaction[], range: DateRange): Paise {
  let spent = 0;
  for (const tx of transactions) {
    if (isInRange(tx, range)) spent += tx.amount;
  }
  return spent;
}

/** Whole-number percent change, or null when there is no meaningful baseline. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

// ---------------------------------------------------------------------------
// Spending chart
// ---------------------------------------------------------------------------

export interface SeriesPoint {
  /** Shown in the chart tooltip, e.g. "Mon", "5–8 Nov", "Jan". */
  label: string;
  value: Paise;
}

/** Days per point in the Month view (1–4, 5–8, …), keeping the chart readable. */
const MONTH_BUCKET_DAYS = 4;

/** Describes how big each chart point is, for the caption above the chart. */
export const SPENDING_BUCKET_CAPTION: Record<Period, string> = {
  week: "Spent per day",
  month: `Spent every ${MONTH_BUCKET_DAYS} days`,
  year: "Spent per month",
};

interface Bucket {
  start: Date;
  /** Inclusive. */
  end: Date;
  label: string;
}

/** "29 Nov" for one day, "5–8 Nov" for a range within a month. */
function formatDayRange(start: Date, end: Date): string {
  const month = MONTHS_SHORT[start.getMonth()];
  return start.getDate() === end.getDate()
    ? `${start.getDate()} ${month}`
    : `${start.getDate()}–${end.getDate()} ${month}`;
}

/**
 * Splits the elapsed part of the period into consecutive time slices.
 * The last slice is cut off at today, so future days never appear.
 */
function getBuckets(period: Period, range: DateRange): Bucket[] {
  const buckets: Bucket[] = [];
  const today = startOfDay(range.end);

  if (period === "week") {
    for (let day = range.start; day <= today; day = addDays(day, 1)) {
      buckets.push({ start: day, end: endOfDay(day), label: WEEKDAYS_SHORT[day.getDay()] });
    }
  } else if (period === "month") {
    for (let day = range.start; day <= today; day = addDays(day, MONTH_BUCKET_DAYS)) {
      const last = addDays(day, MONTH_BUCKET_DAYS - 1);
      const lastDay = last < today ? last : today;
      buckets.push({ start: day, end: endOfDay(lastDay), label: formatDayRange(day, lastDay) });
    }
  } else {
    for (let month = 0; month <= today.getMonth(); month += 1) {
      const start = new Date(today.getFullYear(), month, 1);
      const monthEnd = new Date(today.getFullYear(), month + 1, 0);
      const end = month === today.getMonth() ? endOfDay(today) : endOfDay(monthEnd);
      buckets.push({ start, end, label: MONTHS_SHORT[month] });
    }
  }

  return buckets;
}

/**
 * Total spent in each time slice of the period, oldest first,
 * so every expense shows up as a rise at the time it happened.
 * Always returns at least two points, because a line needs two.
 */
export function buildSpendingSeries(
  transactions: Transaction[],
  period: Period,
  range: DateRange,
): SeriesPoint[] {
  const points = getBuckets(period, range).map((bucket) => ({
    label: bucket.label,
    value: totalSpent(transactions, bucket),
  }));

  // On the first day of a period there is only one slice: start the line at zero.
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
    if (!isInRange(tx, range)) continue;
    totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amount);
  }

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);

  // Keep the top N named categories; fold the rest into "Others".
  const top = sorted.slice(0, maxSlices);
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
    if (!isInRange(tx, range)) continue;
    spentByCategory.set(tx.categoryId, (spentByCategory.get(tx.categoryId) ?? 0) + tx.amount);
  }

  return budgets.map((budget) => {
    const spent = spentByCategory.get(budget.categoryId) ?? 0;
    return { budget, spent, onTrack: spent <= budget.limit };
  });
}

export interface MonthlyLimitProgress {
  limit: Paise;
  spent: Paise;
  /** limit - spent; negative once the limit is exceeded. */
  remaining: Paise;
  /** spent / limit, 0–1+ (above 1 when over the limit). */
  ratio: number;
}

/** This calendar month's spending against the user's overall monthly limit, if one is set. */
export function getMonthlyLimitProgress(
  limit: Paise | null,
  transactions: Transaction[],
  now: Date,
): MonthlyLimitProgress | null {
  if (limit === null || limit <= 0) return null;
  const spent = totalSpent(transactions, { start: startOfMonth(now), end: endOfDay(now) });
  return { limit, spent, remaining: limit - spent, ratio: spent / limit };
}
