import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ErrorState, LoadingState } from "@/components/ui/data-state";
import EmptyState from "@/components/ui/empty-state";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, FontSize, Spacing } from "@/theme";
import { formatFullDate } from "@/utils/date";
import { formatMoney } from "@/utils/format";

import {
  biggestCategoryChanges,
  busiestWeekday,
  compareWithLastMonth,
  hasRecentSpending,
  monthlyTrend,
  recurringPayments,
  savingsRate,
  spendingPace,
  topCategories,
  topMerchants,
} from "../insights-logic";
import BigNumber from "./big-number";
import InsightCard from "./insight-card";
import MonthTrendChart from "./month-trend-chart";
import RankedList from "./ranked-list";

/** "+₹2,000" / "-₹3,000" for a change in spending. */
function signedMoney(paise: number): string {
  return `${paise > 0 ? "+" : "-"}${formatMoney(Math.abs(paise))}`;
}

/**
 * Insights tab: how this month compares with last month, where the money
 * goes, the month-end forecast, savings rate, recurring payments and a
 * six-month trend. Everything is calculated on the device from the user's
 * own transactions (see insights-logic.ts).
 */
export default function InsightsScreen() {
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useFinanceStore((state) => state.categories);
  const status = useFinanceStore((state) => state.status);
  const error = useFinanceStore((state) => state.error);
  const isRefreshing = useFinanceStore((state) => state.isRefreshing);
  const load = useFinanceStore((state) => state.load);
  const expectedIncome = useAuthStore((state) => state.user?.monthlyIncome ?? null);
  // Reference time for "this month", fixed while the tab is open.
  const [now] = useState(() => new Date());

  if (status === "idle" || status === "loading") return <LoadingState label="Crunching numbers…" />;
  if (status === "error") return <ErrorState message={error ?? ""} onRetry={() => void load()} />;

  const header = (
    <Text style={styles.title} accessibilityRole="header">
      Insights
    </Text>
  );

  if (!hasRecentSpending(transactions, now)) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.padded}>{header}</View>
        <EmptyState
          icon="bulb-outline"
          title="Nothing to analyse yet"
          message="Insights appear here once you've added a few expenses."
        />
      </SafeAreaView>
    );
  }

  const comparison = compareWithLastMonth(transactions, now);
  const changes = biggestCategoryChanges(transactions, categories, now);
  const pace = spendingPace(transactions, now);
  const weekday = busiestWeekday(transactions, now);
  const savings = savingsRate(transactions, now, expectedIncome);
  const categoriesTop = topCategories(transactions, categories, now);
  const merchantsTop = topMerchants(transactions, now);
  const recurring = recurringPayments(transactions, categories, now);
  const trend = monthlyTrend(transactions, now);
  const monthEnd = new Date(now.getFullYear(), now.getMonth(), pace.daysInMonth);

  // Spending less than last month is good (green); more is red.
  const comparisonColor =
    comparison.change === null ? Colors.text : comparison.change <= 0 ? Colors.success : Colors.danger;
  const comparisonText =
    comparison.change === null
      ? `Nothing spent in the same days of ${comparison.previousLabel}`
      : `${Math.abs(comparison.change)}% ${comparison.change <= 0 ? "less" : "more"} than the same days of ${comparison.previousLabel} (${formatMoney(comparison.previousSpent)})`;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void load({ pullToRefresh: true })}
            tintColor={Colors.primaryLight}
          />
        }
      >
        {header}

        <InsightCard icon="swap-vertical-outline" color={Colors.blue} title="This month so far">
          <BigNumber value={formatMoney(comparison.spent)} caption="spent this month" />
          <Text style={[styles.statement, { color: comparisonColor }]}>{comparisonText}</Text>
          {changes.length > 0 && (
            <>
              <Text style={styles.subheading}>Biggest changes</Text>
              <RankedList
                items={changes.map((row) => ({
                  key: row.category.id,
                  icon: row.category.icon,
                  color: row.category.color,
                  title: row.category.name,
                  value: signedMoney(row.difference),
                  detail:
                    row.change === null
                      ? `New this month · ${formatMoney(row.spent)}`
                      : `${row.change > 0 ? "+" : ""}${row.change}% vs ${comparison.previousLabel}`,
                }))}
              />
            </>
          )}
        </InsightCard>

        <InsightCard icon="speedometer-outline" color={Colors.orange} title="Month-end forecast">
          <BigNumber
            value={formatMoney(pace.projected)}
            caption={`likely by ${formatFullDate(monthEnd)} at your current pace`}
          />
          <Text style={styles.statement}>
            You spend about {formatMoney(pace.dailyAverage)} a day ({pace.daysElapsed} of{" "}
            {pace.daysInMonth} days so far).
          </Text>
          {weekday && (
            <Text style={styles.statement}>
              You spend most on {weekday.weekday}s ({Math.round(weekday.share * 100)}% of everyday
              spending lately).
            </Text>
          )}
        </InsightCard>

        {savings && (
          <InsightCard icon="leaf-outline" color={Colors.success} title="Savings rate">
            <BigNumber
              value={`${Math.round(savings.rate * 100)}%`}
              color={savings.rate >= 0 ? Colors.success : Colors.danger}
              caption={
                savings.rate >= 0
                  ? "of this month's income kept so far"
                  : "spent more than this month's income"
              }
            />
            <Text style={styles.statement}>
              {formatMoney(savings.income)} income − {formatMoney(savings.spent)} spent
              {savings.usesExpectedIncome ? " (using the monthly income from your profile)" : ""}.
            </Text>
          </InsightCard>
        )}

        {categoriesTop.length > 0 && (
          <InsightCard icon="pie-chart-outline" color={Colors.purple} title="Top categories">
            <RankedList
              items={categoriesTop.map((row) => ({
                key: row.category.id,
                icon: row.category.icon,
                color: row.category.color,
                title: row.category.name,
                value: formatMoney(row.spent),
                detail: `${Math.round(row.share * 100)}% of spending`,
                share: row.share,
              }))}
            />
          </InsightCard>
        )}

        {merchantsTop.length > 0 && (
          <InsightCard icon="storefront-outline" color={Colors.teal} title="Where you spent most">
            <RankedList
              items={merchantsTop.map((row) => ({
                key: row.merchant,
                icon: "storefront-outline",
                color: Colors.teal,
                title: row.merchant,
                value: formatMoney(row.spent),
                detail: `${row.count} payment${row.count === 1 ? "" : "s"}`,
              }))}
            />
          </InsightCard>
        )}

        {recurring.length > 0 && (
          <InsightCard icon="repeat-outline" color={Colors.indigo} title="Recurring payments">
            <BigNumber
              value={formatMoney(recurring.reduce((total, row) => total + row.amount, 0))}
              caption="about this much each month"
            />
            <RankedList
              items={recurring.map((row) => ({
                key: row.merchant,
                icon: row.category?.icon ?? "repeat-outline",
                color: row.category?.color ?? Colors.indigo,
                title: row.merchant,
                value: formatMoney(row.amount),
                detail: `Last paid ${formatFullDate(new Date(row.lastPaid))}`,
              }))}
            />
          </InsightCard>
        )}

        <InsightCard icon="bar-chart-outline" color={Colors.primaryLight} title="Last 6 months">
          <MonthTrendChart months={trend} />
        </InsightCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  padded: {
    paddingHorizontal: Spacing.lg,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "800",
    paddingTop: Spacing.sm,
  },
  statement: {
    color: Colors.textSoft,
    fontSize: FontSize.md,
    lineHeight: 20,
  },
  subheading: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: Spacing.xs,
  },
});
