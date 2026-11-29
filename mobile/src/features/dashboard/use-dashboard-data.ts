import { useState } from "react";

import { useFinanceStore } from "@/store/finance-store";
import {
  buildSpendingSeries,
  buildCategoryBreakdown,
  getBudgetProgress,
  getPeriodRange,
  percentChange,
  summarize,
  type Period,
  SPENDING_BUCKET_CAPTION,
} from "@/store/selectors";
import { Colors } from "@/theme";

/** Everything the dashboard renders for the selected period, derived from the store. */
export function useDashboardData(period: Period) {
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useFinanceStore((state) => state.categories);
  const budgets = useFinanceStore((state) => state.budgets);

  // Captured once per mount so the period boundaries stay stable across re-renders.
  const [now] = useState(() => new Date());

  const range = getPeriodRange(period, now);
  const totals = summarize(transactions, range);
  const previousTotals = summarize(transactions, range.previous);
  const budgetProgress = getBudgetProgress(budgets, transactions, now);

  return {
    title: range.title,
    comparisonLabel: range.comparisonLabel,
    totals,
    netChange: percentChange(totals.net, previousTotals.net),
    chart: buildSpendingSeries(transactions, period, range),
    chartCaption: SPENDING_BUCKET_CAPTION[period],
    breakdown: buildCategoryBreakdown(transactions, categories, range, {
      othersColor: Colors.lavender,
    }),
    budgets: {
      onTrack: budgetProgress.filter((item) => item.onTrack).length,
      total: budgetProgress.length,
    },
  };
}
