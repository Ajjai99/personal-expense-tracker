import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import HeaderBackdrop from "@/components/layout/header-backdrop";
import { ErrorState, LoadingState } from "@/components/ui/data-state";
import EmptyState from "@/components/ui/empty-state";
import MonthPicker from "@/components/ui/month-picker";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import {
  buildCategoryBreakdown,
  getMonthlyLimitProgress,
  getPeriodRange,
} from "@/store/selectors";
import { Colors, FontSize, Radius, Shadow, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";
import { monthReferenceDate, startOfMonth } from "@/utils/date";
import { formatMoney } from "@/utils/format";

import {
  biggestCategoryChanges,
  busiestWeekday,
  compareWithLastMonth,
  monthlyTrend,
  spendingPace,
} from "../insights-logic";
import BigNumber from "./big-number";
import CategoryDonut from "./category-donut";
import InsightCard from "./insight-card";
import MonthTrendChart from "./month-trend-chart";
import RankedList from "./ranked-list";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "+₹2,000" / "-₹3,000" for a change in spending. */
function signedMoney(paise: number): string {
  return `${paise > 0 ? "+" : "-"}${formatMoney(Math.abs(paise))}`;
}

/**
 * Insights tab for a chosen month: what was spent with the change from the
 * month before and a six-month trend, a safe daily amount, the busiest day,
 * top categories and the biggest changes. Everything is calculated on the
 * device from the user's own transactions (see insights-logic.ts).
 */
export default function InsightsScreen() {
  const router = useRouter();
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useFinanceStore((state) => state.categories);
  const status = useFinanceStore((state) => state.status);
  const error = useFinanceStore((state) => state.error);
  const isRefreshing = useFinanceStore((state) => state.isRefreshing);
  const load = useFinanceStore((state) => state.load);
  const monthlyLimit = useAuthStore((state) => state.user?.monthlyLimit ?? null);
  // Today, fixed while the tab is open, and the month being looked at.
  const [now] = useState(() => new Date());
  const [month, setMonth] = useState(() => startOfMonth(now));

  if (status === "idle" || status === "loading") return <LoadingState label="Crunching numbers…" />;
  if (status === "error") return <ErrorState message={error ?? ""} onRetry={() => void load()} />;

  // "Now" for the chosen month: today, or the last moment of a past month.
  const reference = monthReferenceDate(month, now);
  const isCurrentMonth = reference === now;
  const monthName = MONTH_NAMES[month.getMonth()];

  const header = (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text style={styles.title} accessibilityRole="header">
          Insights
        </Text>
        <Text style={styles.subtitle}>Where your money went</Text>
      </View>
      <MonthPicker value={month} onChange={setMonth} now={now} />
    </View>
  );

  const comparison = compareWithLastMonth(transactions, reference);

  if (comparison.spent === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <HeaderBackdrop height={300} />
        <View style={styles.padded}>{header}</View>
        <EmptyState
          icon="bulb-outline"
          title="Nothing to analyse yet"
          message={`Insights appear here once you've added expenses for ${monthName}.`}
        />
      </SafeAreaView>
    );
  }

  const changes = biggestCategoryChanges(transactions, categories, reference);
  const pace = spendingPace(transactions, reference);
  const weekday = busiestWeekday(transactions, reference);
  const trend = monthlyTrend(transactions, reference);
  const breakdown = buildCategoryBreakdown(
    transactions,
    categories,
    getPeriodRange("month", reference),
    { othersColor: Colors.lavender },
  );
  const limit = isCurrentMonth ? getMonthlyLimitProgress(monthlyLimit, transactions, now) : null;
  const daysLeft = pace.daysInMonth - pace.daysElapsed + 1;

  const comparisonText =
    comparison.change === null
      ? `Nothing spent in the same days of ${comparison.previousLabel}`
      : `${Math.abs(comparison.change)}% ${comparison.change <= 0 ? "less" : "more"} than ${isCurrentMonth ? "the same days of " : ""}${comparison.previousLabel} (${formatMoney(comparison.previousSpent)})`;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <HeaderBackdrop height={300} />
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

        {/* Charcoal card: the month's total, the change and six months of bars */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <BigNumber
              onDark
              value={formatMoney(comparison.spent)}
              caption={isCurrentMonth ? "spent this month" : `spent in ${monthName}`}
            />
            {comparison.change !== null && (
              <View
                style={styles.changeBadge}
                accessible
                accessibilityLabel={`${Math.abs(comparison.change)} percent ${comparison.change <= 0 ? "less" : "more"} than ${comparison.previousLabel}`}
              >
                <Ionicons
                  name={comparison.change <= 0 ? "arrow-down" : "arrow-up"}
                  size={13}
                  color={Colors.charcoal}
                />
                <Text style={styles.changeBadgeText}>
                  {Math.abs(comparison.change)}% vs {comparison.previousLabel.slice(0, 3)}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.heroStatement}>{comparisonText}</Text>
          <MonthTrendChart months={trend} onDark />
        </View>

        <View style={styles.tiles}>
          {isCurrentMonth ? (
            <SafeToSpendTile
              remaining={limit?.remaining ?? null}
              daysLeft={daysLeft}
              onSetLimit={() => router.push("/monthly-limit")}
            />
          ) : (
            <StatTile
              icon="time-outline"
              label="Daily average"
              value={formatMoney(pace.dailyAverage)}
              unit=" / day"
              detail={`over ${pace.daysInMonth} days`}
            />
          )}
          <StatTile
            icon="calendar-outline"
            label="Busiest day"
            value={weekday ? weekday.weekday : "Not yet"}
            detail={
              weekday
                ? `${Math.round(weekday.share * 100)}% of everyday spending`
                : "Needs a few more expenses"
            }
          />
        </View>

        <InsightCard icon="pie-chart-outline" title="Top categories">
          <CategoryDonut total={breakdown.total} categories={breakdown.slices} />
        </InsightCard>

        {changes.length > 0 && (
          <InsightCard icon="swap-vertical-outline" title="Biggest changes">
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
          </InsightCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface SafeToSpendTileProps {
  /** What is left of the monthly limit; null when no limit is set. */
  remaining: number | null;
  daysLeft: number;
  onSetLimit: () => void;
}

/** How much can be spent per day for the rest of the month without passing the limit. */
function SafeToSpendTile({ remaining, daysLeft, onSetLimit }: SafeToSpendTileProps) {
  if (remaining === null) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Safe to spend: set a monthly limit to see it"
        onPress={onSetLimit}
        style={({ pressed }) => [styles.tilePressable, pressed && styles.pressed]}
      >
        <StatTile
          icon="flag-outline"
          label="Safe to spend"
          value="Set a limit"
          detail="to see a daily amount"
        />
      </Pressable>
    );
  }
  if (remaining <= 0) {
    return (
      <StatTile
        icon="flag-outline"
        label="Safe to spend"
        value={formatMoney(0)}
        unit=" / day"
        detail={remaining < 0 ? `${formatMoney(-remaining)} over your limit` : "Limit reached"}
      />
    );
  }
  return (
    <StatTile
      icon="time-outline"
      label="Safe to spend"
      value={formatMoney(Math.floor(remaining / daysLeft))}
      unit=" / day"
      detail={daysLeft === 1 ? "for the last day" : `for the next ${daysLeft} days`}
    />
  );
}

interface StatTileProps {
  icon: IconName;
  label: string;
  value: string;
  /** Small suffix after the value, e.g. " / day". */
  unit?: string;
  detail: string;
}

/** Small white card: charcoal icon tile, label, value and a detail line. */
function StatTile({ icon, label, value, unit, detail }: StatTileProps) {
  return (
    <View
      style={styles.tile}
      accessible
      accessibilityLabel={`${label}: ${value}${unit ?? ""}, ${detail}`}
    >
      <View style={styles.tileIcon}>
        <Ionicons name={icon} size={17} color={Colors.lemon} />
      </View>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit && <Text style={styles.tileUnit}>{unit}</Text>}
      </Text>
      <Text style={styles.tileDetail}>{detail}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  padded: {
    paddingHorizontal: 20,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.base,
    marginTop: 2,
  },
  hero: {
    gap: Spacing.md,
    padding: 18,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.charcoal,
    ...Shadow.raised,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  changeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: Colors.lemon,
  },
  changeBadgeText: {
    color: Colors.charcoal,
    fontSize: FontSize.sm,
    fontWeight: "800",
  },
  heroStatement: {
    color: Colors.onCharcoalMuted,
    fontSize: FontSize.md,
    lineHeight: 20,
  },
  tiles: {
    flexDirection: "row",
    gap: 10,
  },
  tilePressable: {
    flex: 1,
    flexDirection: "row",
  },
  pressed: {
    opacity: 0.8,
  },
  tile: {
    flex: 1,
    padding: 14,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
    ...Shadow.card,
  },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.charcoal,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: 10,
  },
  tileValue: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 2,
  },
  tileUnit: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    fontWeight: "600",
  },
  tileDetail: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: 2,
  },
});
