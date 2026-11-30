import { StyleSheet, Text, View } from "react-native";

import Card from "@/components/ui/card";
import ProgressBar from "@/components/ui/progress-bar";
import { Colors, FontSize, Spacing } from "@/theme";
import { formatMoney } from "@/utils/format";

import { budgetHealth, type BudgetOverview } from "../budget-logic";
import { HEALTH_STYLE } from "../health-style";

interface BudgetOverviewCardProps {
  overview: BudgetOverview;
}

/**
 * Totals across all budgets for the month: spent vs limit, what's left and,
 * for the current month, how much can safely be spent per day.
 */
export default function BudgetOverviewCard({ overview }: BudgetOverviewCardProps) {
  const { totalSpent, totalLimit, totalRemaining, safePerDay, month } = overview;
  const { color } = HEALTH_STYLE[budgetHealth(totalSpent, totalLimit)];
  const isOver = totalRemaining < 0;

  const leftText = isOver
    ? `Over by ${formatMoney(-totalRemaining)}`
    : `${formatMoney(totalRemaining)} left`;
  const daysText = month.isCurrentMonth
    ? `${month.daysLeft} day${month.daysLeft === 1 ? "" : "s"} left`
    : "Month ended";

  return (
    <Card
      style={styles.card}
      accessible
      accessibilityLabel={
        `${formatMoney(totalSpent)} of ${formatMoney(totalLimit)} spent. ${leftText}. ${daysText}.` +
        (safePerDay !== null ? ` Safe to spend ${formatMoney(safePerDay)} a day.` : "")
      }
    >
      <Text style={styles.caption}>Spent across all budgets</Text>
      <Text style={styles.amount}>
        {formatMoney(totalSpent)}
        <Text style={styles.ofLimit}> of {formatMoney(totalLimit)}</Text>
      </Text>

      <ProgressBar value={totalLimit > 0 ? totalSpent / totalLimit : 0} color={color} height={10} />

      <View style={styles.row}>
        <Text style={[styles.detail, isOver && { color: Colors.danger }]}>{leftText}</Text>
        <Text style={styles.detail}>{daysText}</Text>
      </View>

      {safePerDay !== null && (
        <View style={styles.safeBox}>
          <Text style={styles.safeLabel}>Safe to spend</Text>
          <Text style={styles.safeValue}>{formatMoney(safePerDay)} / day</Text>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  caption: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  amount: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "800",
  },
  ofLimit: {
    color: Colors.textSecondary,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  detail: {
    color: Colors.textSoft,
    fontSize: FontSize.md,
    fontWeight: "600",
  },
  safeBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  safeLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
  safeValue: {
    color: Colors.success,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
