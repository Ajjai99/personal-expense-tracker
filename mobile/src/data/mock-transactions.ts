import type { Transaction } from "@/types/finance";
import { addDays, startOfDay, startOfYear } from "@/utils/date";
import { rupeesToPaise } from "@/utils/money";

import { AccountIds, CategoryIds } from "./defaults";

/**
 * Generates realistic demo transactions from 1 Jan of last year up to `now`,
 * so that every dashboard period (and its comparison period) has data.
 * Seeded, so the same `now` date always produces the same list.
 *
 * Remove once transactions come from the backend.
 */

// Small deterministic PRNG (mulberry32).
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Spend {
  merchant: string;
  categoryId: string;
  min: number;
  max: number;
  /** Relative likelihood of being picked on a given day. */
  weight: number;
}

const dailySpends: Spend[] = [
  { merchant: "Starbucks Coffee", categoryId: CategoryIds.dining, min: 280, max: 650, weight: 5 },
  { merchant: "Swiggy", categoryId: CategoryIds.dining, min: 350, max: 1400, weight: 5 },
  { merchant: "Zomato", categoryId: CategoryIds.dining, min: 300, max: 1200, weight: 3 },
  { merchant: "Reliance Fresh", categoryId: CategoryIds.groceries, min: 600, max: 3500, weight: 4 },
  { merchant: "BigBasket", categoryId: CategoryIds.groceries, min: 900, max: 4200, weight: 2 },
  { merchant: "Uber", categoryId: CategoryIds.transport, min: 150, max: 650, weight: 4 },
  { merchant: "Lyft", categoryId: CategoryIds.transport, min: 180, max: 2200, weight: 1 },
  { merchant: "Amazon", categoryId: CategoryIds.shopping, min: 500, max: 5000, weight: 2 },
  { merchant: "Myntra", categoryId: CategoryIds.shopping, min: 800, max: 3500, weight: 1 },
  { merchant: "Apollo Pharmacy", categoryId: CategoryIds.health, min: 200, max: 1500, weight: 1 },
  { merchant: "BookMyShow", categoryId: CategoryIds.entertainment, min: 300, max: 1200, weight: 1 },
];

const totalWeight = dailySpends.reduce((sum, spend) => sum + spend.weight, 0);

export function generateMockTransactions(now: Date): Transaction[] {
  const random = createRandom(20261129);
  const transactions: Transaction[] = [];
  let counter = 0;

  const between = (min: number, max: number) =>
    Math.round(min + random() * (max - min));

  const atTime = (day: Date, hour: number, minute: number) => {
    const date = new Date(day);
    date.setHours(hour, minute, 0, 0);
    return date;
  };

  const add = (tx: Omit<Transaction, "id" | "date">, date: Date) => {
    if (date > now) return;
    counter += 1;
    transactions.push({ ...tx, id: `mock-${counter}`, date: date.toISOString() });
  };

  const pickSpend = () => {
    let roll = random() * totalWeight;
    for (const spend of dailySpends) {
      roll -= spend.weight;
      if (roll <= 0) return spend;
    }
    return dailySpends[0];
  };

  const firstDay = startOfYear(new Date(now.getFullYear() - 1, 0, 1));
  const today = startOfDay(now);

  for (let day = firstDay; day <= today; day = addDays(day, 1)) {
    const dayOfMonth = day.getDate();

    // Monthly fixed items
    if (dayOfMonth === 1) {
      add(
        {
          type: "income",
          amount: rupeesToPaise(240000),
          categoryId: CategoryIds.salary,
          accountId: AccountIds.everyday,
          merchant: "Salary",
          isRecurring: true,
        },
        atTime(day, 10, 0),
      );
    }

    if (dayOfMonth === 2) {
      add(
        {
          type: "transfer",
          amount: rupeesToPaise(30000),
          accountId: AccountIds.everyday,
          toAccountId: AccountIds.savings,
          merchant: "Transfer to Savings",
          isRecurring: true,
        },
        atTime(day, 9, 0),
      );
    }

    if (dayOfMonth === 3) {
      add(
        {
          type: "expense",
          amount: rupeesToPaise(42000),
          categoryId: CategoryIds.housing,
          accountId: AccountIds.everyday,
          merchant: "Rent",
          isRecurring: true,
        },
        atTime(day, 11, 30),
      );
    }

    if (dayOfMonth === 5) {
      add(
        {
          type: "expense",
          amount: rupeesToPaise(2200),
          categoryId: CategoryIds.transport,
          accountId: AccountIds.everyday,
          merchant: "Metro Transit",
          isRecurring: true,
        },
        atTime(day, 9, 10),
      );
    }

    if (dayOfMonth === 10) {
      add(
        {
          type: "expense",
          amount: rupeesToPaise(between(1800, 3200)),
          categoryId: CategoryIds.housing,
          accountId: AccountIds.everyday,
          merchant: "Electricity Bill",
          isRecurring: true,
        },
        atTime(day, 18, 0),
      );
    }

    // Freelance income roughly every other month
    if (dayOfMonth === 15 && day.getMonth() % 2 === 0) {
      add(
        {
          type: "income",
          amount: rupeesToPaise(between(15000, 35000)),
          categoryId: CategoryIds.freelance,
          accountId: AccountIds.everyday,
          merchant: "Freelance project",
          isRecurring: false,
        },
        atTime(day, 16, 0),
      );
    }

    // 0–3 everyday purchases
    const purchases = Math.floor(random() * 4);
    for (let i = 0; i < purchases; i += 1) {
      const spend = pickSpend();
      add(
        {
          type: "expense",
          amount: rupeesToPaise(between(spend.min, spend.max)),
          categoryId: spend.categoryId,
          accountId: random() < 0.15 ? AccountIds.cash : AccountIds.everyday,
          merchant: spend.merchant,
          isRecurring: false,
        },
        atTime(day, between(8, 22), between(0, 59)),
      );
    }
  }

  // Newest first, matching how lists display them.
  return transactions.sort((a, b) => b.date.localeCompare(a.date));
}
