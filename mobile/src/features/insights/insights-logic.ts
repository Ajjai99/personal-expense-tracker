import {
  getPeriodRange,
  isInRange,
  percentChange,
  summarize,
  type DateRange,
} from "@/store/selectors";
import type { Category, Paise, Transaction } from "@/types/finance";
import { addDays, addMonths, endOfDay, startOfDay, startOfMonth } from "@/utils/date";

/*
 * Pure calculations behind the Insights screen. Everything is derived from
 * the user's transactions (and, for the savings rate, their stated income).
 * "This month" always means the 1st up to today, and comparisons with last
 * month use the same number of days so they're fair.
 */

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Spending patterns need a little history before they mean anything. */
const MIN_EXPENSES_FOR_PATTERN = 5;
const PATTERN_LOOKBACK_DAYS = 90;
/** A recurring payment counts as "current" if it was paid within this window. */
const RECURRING_LOOKBACK_DAYS = 45;

function expensesIn(transactions: Transaction[], range: DateRange): Transaction[] {
  return transactions.filter((tx) => tx.type === "expense" && isInRange(tx, range));
}

function sum(transactions: Transaction[]): Paise {
  return transactions.reduce((total, tx) => total + tx.amount, 0);
}

// --- This month vs last month ---------------------------------------------------

export interface MonthComparison {
  spent: Paise;
  /** Spent in the same days of last month (1st – same date). */
  previousSpent: Paise;
  /** Whole-number % change, null without last-month spending to compare with. */
  change: number | null;
  /** e.g. "October" */
  previousLabel: string;
}

export function compareWithLastMonth(transactions: Transaction[], now: Date): MonthComparison {
  const range = getPeriodRange("month", now);
  const spent = summarize(transactions, range).expenses;
  const previousSpent = summarize(transactions, range.previous).expenses;
  return {
    spent,
    previousSpent,
    change: percentChange(spent, previousSpent),
    previousLabel: range.comparisonLabel,
  };
}

export interface CategoryChange {
  category: Category;
  spent: Paise;
  previousSpent: Paise;
  /** spent − previousSpent (positive = spending more). */
  difference: Paise;
  /** Whole-number % change, null when there was nothing last month. */
  change: number | null;
}

/** Expense categories whose spending moved the most vs the same days last month. */
export function biggestCategoryChanges(
  transactions: Transaction[],
  categories: Category[],
  now: Date,
  limit = 3,
): CategoryChange[] {
  const range = getPeriodRange("month", now);
  const current = expensesIn(transactions, range);
  const previous = expensesIn(transactions, range.previous);

  return categories
    .filter((category) => category.kind === "expense")
    .map((category) => {
      const spent = sum(current.filter((tx) => tx.categoryId === category.id));
      const previousSpent = sum(previous.filter((tx) => tx.categoryId === category.id));
      return {
        category,
        spent,
        previousSpent,
        difference: spent - previousSpent,
        change: percentChange(spent, previousSpent),
      };
    })
    .filter((row) => row.difference !== 0)
    .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference))
    .slice(0, limit);
}

// --- Top lists ------------------------------------------------------------------

export interface TopCategory {
  category: Category;
  spent: Paise;
  /** Share of this month's spending, 0–1. */
  share: number;
}

export function topCategories(
  transactions: Transaction[],
  categories: Category[],
  now: Date,
  limit = 5,
): TopCategory[] {
  const expenses = expensesIn(transactions, getPeriodRange("month", now));
  const total = sum(expenses);
  if (total === 0) return [];

  return categories
    .map((category) => {
      const spent = sum(expenses.filter((tx) => tx.categoryId === category.id));
      return { category, spent, share: spent / total };
    })
    .filter((row) => row.spent > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, limit);
}

export interface TopMerchant {
  /** As first written by the user, e.g. "Swiggy". */
  merchant: string;
  spent: Paise;
  count: number;
}

/** Where the money went this month, grouping merchant names case-insensitively. */
export function topMerchants(transactions: Transaction[], now: Date, limit = 5): TopMerchant[] {
  const groups = new Map<string, TopMerchant>();
  for (const tx of expensesIn(transactions, getPeriodRange("month", now))) {
    const key = tx.merchant.trim().toLowerCase();
    const group = groups.get(key) ?? { merchant: tx.merchant.trim(), spent: 0, count: 0 };
    group.spent += tx.amount;
    group.count += 1;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.spent - a.spent).slice(0, limit);
}

// --- Pace and forecast ------------------------------------------------------------

export interface SpendingPace {
  spentSoFar: Paise;
  daysElapsed: number;
  daysInMonth: number;
  /** Average spend per day so far this month. */
  dailyAverage: Paise;
  /**
   * Likely total by month end: recurring payments (rent, subscriptions) are
   * counted once, and everyday spending is extended at its current daily rate.
   */
  projected: Paise;
}

export function spendingPace(transactions: Transaction[], now: Date): SpendingPace {
  const expenses = expensesIn(transactions, getPeriodRange("month", now));
  const daysElapsed = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  const recurring = sum(expenses.filter((tx) => tx.isRecurring));
  const everyday = sum(expenses.filter((tx) => !tx.isRecurring));
  const spentSoFar = recurring + everyday;

  return {
    spentSoFar,
    daysElapsed,
    daysInMonth,
    dailyAverage: Math.round(spentSoFar / daysElapsed),
    projected: recurring + Math.round((everyday / daysElapsed) * daysInMonth),
  };
}

export interface WeekdayPattern {
  /** e.g. "Saturday" */
  weekday: string;
  /** That day's share of everyday spending over the last 90 days, 0–1. */
  share: number;
}

/** The day of the week with the most everyday (non-recurring) spending lately. */
export function busiestWeekday(transactions: Transaction[], now: Date): WeekdayPattern | null {
  const range = { start: addDays(startOfDay(now), -PATTERN_LOOKBACK_DAYS), end: endOfDay(now) };
  const everyday = expensesIn(transactions, range).filter((tx) => !tx.isRecurring);
  if (everyday.length < MIN_EXPENSES_FOR_PATTERN) return null;

  const totals = new Array<number>(7).fill(0);
  for (const tx of everyday) totals[new Date(tx.date).getDay()] += tx.amount;

  const best = totals.indexOf(Math.max(...totals));
  return { weekday: WEEKDAYS[best], share: totals[best] / sum(everyday) };
}

// --- Savings --------------------------------------------------------------------

export interface SavingsRate {
  income: Paise;
  spent: Paise;
  /** (income − spent) / income; negative when spending exceeded income. */
  rate: number;
  /** True when no income was recorded yet and the profile's monthly income was used. */
  usesExpectedIncome: boolean;
}

/**
 * Share of this month's income kept so far. Uses recorded income; if none is
 * recorded yet, falls back to the monthly income from the profile.
 */
export function savingsRate(
  transactions: Transaction[],
  now: Date,
  expectedIncome: Paise | null,
): SavingsRate | null {
  const { income: recorded, expenses } = summarize(transactions, getPeriodRange("month", now));
  const usesExpectedIncome = recorded === 0 && expectedIncome !== null;
  const income = usesExpectedIncome ? (expectedIncome ?? 0) : recorded;
  if (income <= 0) return null;
  return { income, spent: expenses, rate: (income - expenses) / income, usesExpectedIncome };
}

// --- Recurring payments ----------------------------------------------------------

export interface RecurringPayment {
  merchant: string;
  /** Most recent amount paid. */
  amount: Paise;
  category?: Category;
  lastPaid: string;
}

/** Recurring expenses paid recently (rent, subscriptions, passes), one per merchant. */
export function recurringPayments(
  transactions: Transaction[],
  categories: Category[],
  now: Date,
): RecurringPayment[] {
  const since = addDays(startOfDay(now), -RECURRING_LOOKBACK_DAYS);
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const latestByMerchant = new Map<string, Transaction>();

  for (const tx of transactions) {
    if (tx.type !== "expense" || !tx.isRecurring) continue;
    const date = new Date(tx.date);
    if (date < since || date > endOfDay(now)) continue;
    const key = tx.merchant.trim().toLowerCase();
    const known = latestByMerchant.get(key);
    if (!known || tx.date > known.date) latestByMerchant.set(key, tx);
  }

  return [...latestByMerchant.values()]
    .map((tx) => ({
      merchant: tx.merchant.trim(),
      amount: tx.amount,
      category: tx.categoryId ? categoryById.get(tx.categoryId) : undefined,
      lastPaid: tx.date,
    }))
    .sort((a, b) => b.amount - a.amount);
}

// --- Trend ----------------------------------------------------------------------

export interface MonthTotal {
  /** "Jun" */
  label: string;
  spent: Paise;
  /** The current month is still in progress. */
  isCurrent: boolean;
}

/** Spending per calendar month for the last `months` months, oldest first. */
export function monthlyTrend(transactions: Transaction[], now: Date, months = 6): MonthTotal[] {
  const thisMonth = startOfMonth(now);
  return Array.from({ length: months }, (_, i) => {
    const start = addMonths(thisMonth, i - (months - 1));
    const isCurrent = i === months - 1;
    const end = isCurrent ? endOfDay(now) : endOfDay(new Date(start.getFullYear(), start.getMonth() + 1, 0));
    return {
      label: MONTHS_SHORT[start.getMonth()],
      spent: sum(expensesIn(transactions, { start, end })),
      isCurrent,
    };
  });
}

/** True when there's anything to analyse at all (an expense in the last 6 months). */
export function hasRecentSpending(transactions: Transaction[], now: Date): boolean {
  return monthlyTrend(transactions, now).some((month) => month.spent > 0);
}
