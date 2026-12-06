import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import Card from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/data-state";
import SegmentedControl, { type SegmentOption } from "@/components/ui/segmented-control";
import { useAuthStore } from "@/store/auth-store";
import { showDialog } from "@/store/dialog-store";
import { useFinanceStore } from "@/store/finance-store";
import type { Period } from "@/store/selectors";
import { Colors, FontSize, Spacing } from "@/theme";
import { formatMoney } from "@/utils/format";

import { useDashboardData } from "../use-dashboard-data";
import BudgetStatusCard from "./budget-status-card";
import DashboardHeader from "./dashboard-header";
import GettingStartedCard from "./getting-started-card";
import SpendingChart from "./spending-chart";
import SpendingDonut from "./spending-donut";
import SummaryCard from "./summary-card";
import TrendBadge from "./trend-badge";

const PERIOD_OPTIONS: SegmentOption<Period>[] = [
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
  { label: "Year", value: "year" },
];

/**
 * Home tab: total spent with a chart, the monthly limit, spending breakdown
 * and budget status for the selected period.
 *
 * All numbers come from `useDashboardData`; this component only lays them out.
 */
export default function DashboardScreen() {
  const router = useRouter();
  const userName = useAuthStore((state) => state.user?.name ?? "");
  const status = useFinanceStore((state) => state.status);
  const error = useFinanceStore((state) => state.error);
  const isRefreshing = useFinanceStore((state) => state.isRefreshing);
  const load = useFinanceStore((state) => state.load);
  const hasTransactions = useFinanceStore((state) => state.transactions.length > 0);
  const [period, setPeriod] = useState<Period>("month");
  // `null` means "follow the latest point", which also tracks newly added data.
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);

  const data = useDashboardData(period);

  // First load in progress, or it failed with nothing to show yet.
  if (status === "idle" || status === "loading" || status === "error") {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        {status === "error" ? (
          <ErrorState message={error ?? ""} onRetry={() => void load()} />
        ) : (
          <LoadingState label="Loading your finances…" />
        )}
      </SafeAreaView>
    );
  }

  function handlePeriodChange(next: Period) {
    setPeriod(next);
    setSelectedPoint(null);
  }

  function handleNotificationsPress() {
    showDialog("Notifications", "Notifications will be available in a future release.");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        // Pull down to reload from the server.
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void load({ pullToRefresh: true })}
            tintColor={Colors.primaryLight}
          />
        }
      >
        <DashboardHeader name={userName} onNotificationsPress={handleNotificationsPress} />

        {/* New accounts: point to the first useful actions instead of a page of zeros. */}
        {!hasTransactions && <GettingStartedCard hasBudgets={data.budgets.total > 0} />}

        {/* Total spent headline + trend, then a chart of spending over the period */}
        <View style={styles.cashFlowSection}>
          <Text style={styles.eyebrow}>SPENT · {data.title}</Text>

          <View style={styles.amountRow}>
            <Text style={styles.netAmount}>{formatMoney(data.spent)}</Text>
            {data.spentChange !== null && (
              <TrendBadge change={data.spentChange} comparisonLabel={data.comparisonLabel} />
            )}
          </View>

          <SpendingChart
            data={data.chart}
            caption={data.chartCaption}
            selectedIndex={selectedPoint ?? data.chart.length - 1}
            onSelect={setSelectedPoint}
          />
        </View>

        <SegmentedControl
          size="sm"
          options={PERIOD_OPTIONS}
          value={period}
          onChange={handlePeriodChange}
          style={styles.periodSelector}
        />

        {/* This month against the overall limit, or a nudge to set one. */}
        <View style={styles.summaryRow}>
          {data.monthlyLimit ? (
            <SummaryCard
              title={
                data.monthlyLimit.remaining >= 0
                  ? `Left of ${formatMoney(data.monthlyLimit.limit)} this month`
                  : `Over your ${formatMoney(data.monthlyLimit.limit)} limit`
              }
              amount={Math.abs(data.monthlyLimit.remaining)}
              icon="flag-outline"
              color={data.monthlyLimit.remaining >= 0 ? Colors.success : Colors.danger}
              progress={data.monthlyLimit.ratio * 100}
              tintAmount
            />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Set a monthly spending limit"
              onPress={() => router.push("/edit-profile")}
              style={({ pressed }) => [styles.limitPrompt, pressed && styles.pressed]}
            >
              <Ionicons name="flag-outline" size={18} color={Colors.primaryLight} />
              <Text style={styles.limitPromptText}>Set a monthly spending limit</Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.icon} />
            </Pressable>
          )}
        </View>

        <Text style={styles.sectionTitle} accessibilityRole="header">
          Expenses Breakdown
        </Text>
        <Card style={styles.donutCard}>
          <SpendingDonut total={data.breakdown.total} categories={data.breakdown.slices} />
        </Card>

        <BudgetStatusCard
          onTrack={data.budgets.onTrack}
          total={data.budgets.total}
          onPress={() => router.push("/budgets")}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 15,
    paddingTop: 9,
    // Just enough to clear the tab bar's shadow; more leaves a visible gap.
    paddingBottom: Spacing.xs,
  },
  cashFlowSection: {
    marginBottom: 7,
  },
  eyebrow: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    letterSpacing: 1.1,
    fontWeight: "500",
  },
  amountRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 9,
    marginTop: 7,
  },
  netAmount: {
    color: Colors.text,
    fontSize: FontSize.display,
    fontWeight: "800",
    letterSpacing: -1,
  },
  periodSelector: {
    marginBottom: 13,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 7,
    marginBottom: Spacing.lg,
  },
  limitPrompt: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  pressed: {
    backgroundColor: Colors.surfaceElevated,
  },
  limitPromptText: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: "600",
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
    marginBottom: 9,
    letterSpacing: 0.1,
  },
  donutCard: {
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 13,
    marginBottom: 14,
  },
});
