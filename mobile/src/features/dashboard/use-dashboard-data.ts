import { useState } from "react";

import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import {
  buildSpendingSeries,
  buildCategoryBreakdown,
  getBudgetProgress,
  getMonthlyLimitProgress,
  getPeriodRange,
  percentChange,
  totalSpent,
  type Period,
  SPENDING_BUCKET_CAPTION,
} from "@/store/selectors";
import { Colors } from "@/theme";

/** Everything the dashboard renders for the selected period, derived from the store. */
export function useDashboardData(period: Period) {
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useFinanceStore((state) => state.categories);
  const budgets = useFinanceStore((state) => state.budgets);
  const monthlyLimit = useAuthStore((state) => state.user?.monthlyLimit ?? null);

  // Captured once per mount so the period boundaries stay stable across re-renders.
  const [now] = useState(() => new Date());

  const range = getPeriodRange(period, now);
  const spent = totalSpent(transactions, range);
  const previousSpent = totalSpent(transactions, range.previous);
  const budgetProgress = getBudgetProgress(budgets, transactions, now);

  return {
    title: range.title,
    comparisonLabel: range.comparisonLabel,
    spent,
    spentChange: percentChange(spent, previousSpent),
    chart: buildSpendingSeries(transactions, period, range),
    chartCaption: SPENDING_BUCKET_CAPTION[period],
    breakdown: buildCategoryBreakdown(transactions, categories, range, {
      othersColor: Colors.lavender,
    }),
    /** This calendar month against the overall limit (whatever period is shown); null if unset. */
    monthlyLimit: getMonthlyLimitProgress(monthlyLimit, transactions, now),
    budgets: {
      onTrack: budgetProgress.filter((item) => item.onTrack).length,
      total: budgetProgress.length,
    },
  };
}
