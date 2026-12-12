import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import HeaderBackdrop from "@/components/layout/header-backdrop";
import { ErrorState, LoadingState } from "@/components/ui/data-state";
import TransactionRow from "@/features/activity/components/transaction-row";
import { showDialog } from "@/store/dialog-store";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, FontSize, Spacing } from "@/theme";
import { formatWeekdayDate } from "@/utils/date";
import { formatMoney } from "@/utils/format";

import { useDashboardData } from "../use-dashboard-data";
import DashboardHeader from "./dashboard-header";
import MonthlyLimitCard from "./monthly-limit-card";

/**
 * Home tab, kept to four things: header (settings, date, notifications), what
 * was spent this month with the change from last month, the monthly limit, and
 * the latest expenses.
 */
export default function DashboardScreen() {
  const router = useRouter();
  const status = useFinanceStore((state) => state.status);
  const error = useFinanceStore((state) => state.error);
  const isRefreshing = useFinanceStore((state) => state.isRefreshing);
  const load = useFinanceStore((state) => state.load);
  const categories = useFinanceStore((state) => state.categories);

  const data = useDashboardData();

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

  const categoryById = new Map(categories.map((category) => [category.id, category]));

  function handleNotificationsPress() {
    showDialog("Notifications", "Notifications will be available in a future release.");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <HeaderBackdrop height={380} />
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
        <DashboardHeader
          dateLabel={formatWeekdayDate(data.now)}
          onSettingsPress={() => router.navigate("/(tabs)/profile")}
          onNotificationsPress={handleNotificationsPress}
        />

        {/* This month's spend and how it compares with last month */}
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>This month&apos;s spend</Text>
          <Text style={styles.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(data.spent)}
          </Text>
          {data.spentChange !== null && data.spentChange !== 0 && (
            <SpendChange change={data.spentChange} previousMonth={data.previousMonth} />
          )}
        </View>

        <MonthlyLimitCard
          progress={data.monthlyLimit}
          onPress={() => router.push("/monthly-limit")}
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Recent expenses
          </Text>
          {data.recent.length > 0 && (
            <Pressable
              accessibilityRole="link"
              hitSlop={8}
              onPress={() => router.navigate("/(tabs)/activity")}
            >
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          )}
        </View>

        {data.recent.length > 0 ? (
          <View style={styles.recentList}>
            {data.recent.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                category={categoryById.get(transaction.categoryId)}
                showDate
                onPress={(tx) =>
                  router.push({ pathname: "/transaction/[id]", params: { id: tx.id } })
                }
              />
            ))}
          </View>
        ) : (
          <Text style={styles.empty}>No expenses yet. Tap + to add your first one.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** "12% less than November" in green, or "8% more than November" in red. */
function SpendChange({ change, previousMonth }: { change: number; previousMonth: string }) {
  const isUp = change > 0;
  const color = isUp ? Colors.danger : Colors.success;
  const text = `${Math.abs(change)}% ${isUp ? "more" : "less"} than ${previousMonth}`;

  return (
    <View style={styles.change} accessible accessibilityLabel={text}>
      <Ionicons name={isUp ? "trending-up" : "trending-down"} size={16} color={color} />
      <Text style={[styles.changeText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  hero: {
    alignItems: "center",
    marginTop: 28,
    marginBottom: Spacing.xl,
  },
  heroLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.base - 1,
    fontWeight: "500",
  },
  heroAmount: {
    color: Colors.text,
    fontSize: 42,
    fontWeight: "800",
    letterSpacing: -1,
    marginTop: 6,
  },
  change: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: Spacing.sm,
  },
  changeText: {
    fontSize: FontSize.md,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 26,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  seeAll: {
    color: Colors.primaryLight,
    fontSize: FontSize.base - 1,
    fontWeight: "600",
  },
  recentList: {
    gap: 10,
  },
  empty: {
    color: Colors.textSecondary,
    fontSize: FontSize.base - 1,
  },
});
