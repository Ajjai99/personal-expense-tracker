import { useState } from "react";

import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import {
  getMonthlyLimitProgress,
  getPeriodRange,
  percentChange,
  totalSpent,
} from "@/store/selectors";

/** How many of the latest expenses the dashboard lists. */
export const RECENT_COUNT = 4;

/** Everything the dashboard shows, all for the current calendar month. */
export function useDashboardData() {
  const transactions = useFinanceStore((state) => state.transactions);
  const monthlyLimit = useAuthStore((state) => state.user?.monthlyLimit ?? null);

  // Captured once per mount so "this month" stays stable across re-renders.
  const [now] = useState(() => new Date());

  const month = getPeriodRange("month", now);
  const spent = totalSpent(transactions, month);

  return {
    now,
    spent,
    /** % change against the same days of last month; null when last month had nothing. */
    spentChange: percentChange(spent, totalSpent(transactions, month.previous)),
    /** e.g. "November" */
    previousMonth: month.comparisonLabel,
    /** This month against the overall limit; null if no limit is set. */
    monthlyLimit: getMonthlyLimitProgress(monthlyLimit, transactions, now),
    recent: [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, RECENT_COUNT),
  };
}
