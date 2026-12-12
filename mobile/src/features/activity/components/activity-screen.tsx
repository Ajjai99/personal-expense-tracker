import { useRouter } from "expo-router";
import { useState } from "react";
import { RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import HeaderBackdrop from "@/components/layout/header-backdrop";
import { ErrorState, LoadingState } from "@/components/ui/data-state";
import MonthPicker from "@/components/ui/month-picker";
import EmptyState from "@/components/ui/empty-state";
import { toApiError } from "@/services/api-error";
import { showDialog } from "@/store/dialog-store";
import { useFinanceStore } from "@/store/finance-store";
import { isInRange, totalSpent } from "@/store/selectors";
import {
  filterTransactions,
  groupByDay,
  type TransactionFilter,
} from "@/store/transaction-list";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { Transaction } from "@/types/finance";
import { endOfDay, startOfMonth } from "@/utils/date";
import { formatMoney } from "@/utils/format";

import ActivityToolbar from "./activity-toolbar";
import DaySectionHeader from "./day-section-header";
import TransactionRow from "./transaction-row";

/**
 * Transactions tab: one month's expenses, newest first, grouped by day in
 * white cards. Users can pick the month, search, show only recurring ones,
 * pull to refresh, tap a row to edit it and long-press a row to delete it.
 */
export default function ActivityScreen() {
  const router = useRouter();
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useFinanceStore((state) => state.categories);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);
  const status = useFinanceStore((state) => state.status);
  const error = useFinanceStore((state) => state.error);
  const isRefreshing = useFinanceStore((state) => state.isRefreshing);
  const load = useFinanceStore((state) => state.load);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TransactionFilter>("all");
  // Reference time for "Today" / "Yesterday" labels, fixed while the tab is mounted.
  const [now] = useState(() => new Date());
  const [month, setMonth] = useState(() => startOfMonth(now));

  // Lookup table so each row can find its category in O(1).
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  const monthRange = {
    start: month,
    end: endOfDay(new Date(month.getFullYear(), month.getMonth() + 1, 0)),
  };
  const inMonth = transactions.filter((transaction) => isInRange(transaction, monthRange));
  const visible = filterTransactions(inMonth, categories, { query, filter });
  const sections = groupByDay(visible, now);
  const isFiltering = query.trim() !== "" || filter !== "all";
  const spentInMonth = totalSpent(transactions, monthRange);
  const monthName = MONTH_NAMES[month.getMonth()];

  /** Asks before deleting, since there is no undo yet. */
  function confirmDelete(transaction: Transaction) {
    showDialog(transaction.merchant, "Delete this transaction?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => void deleteWithFeedback(transaction.id),
      },
    ]);
  }

  /** The row disappears immediately; if the server refuses, it comes back with a message. */
  async function deleteWithFeedback(id: string) {
    try {
      await deleteTransaction(id);
    } catch (deleteError) {
      showDialog("Couldn't delete", toApiError(deleteError).message);
    }
  }

  /** What the list shows when it has no rows: loading, an error, or an empty hint. */
  function renderEmpty() {
    if (status === "idle" || status === "loading") return <LoadingState />;
    if (status === "error") return <ErrorState message={error ?? ""} onRetry={() => void load()} />;
    return isFiltering ? (
      <EmptyState
        icon="search-outline"
        title="No matching transactions"
        message="Try a different search or filter."
      />
    ) : (
      <EmptyState
        icon="receipt-outline"
        title={`No expenses in ${monthName}`}
        message="Tap + to add one, or pick another month."
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <HeaderBackdrop height={300} />
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.titleText}>
            <Text style={styles.title} accessibilityRole="header">
              Transactions
            </Text>
            <Text style={styles.subtitle}>
              {formatMoney(spentInMonth)} spent in {monthName}
            </Text>
          </View>
          <MonthPicker value={month} onChange={setMonth} now={now} />
        </View>
        <ActivityToolbar
          query={query}
          onQueryChange={setQuery}
          filter={filter}
          onFilterChange={setFilter}
        />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.listContent}
        renderSectionHeader={({ section }) => (
          <DaySectionHeader title={section.title} total={section.total} />
        )}
        renderItem={({ item, index, section }) => (
          // Rows of one day share a white card: round the first and last.
          <View
            style={[
              styles.dayCardRow,
              index === 0 && styles.dayCardFirst,
              index === section.data.length - 1 ? styles.dayCardLast : styles.dayCardDivider,
            ]}
          >
            <TransactionRow
              variant="plain"
              transaction={item}
              category={categoryById.get(item.categoryId)}
              onPress={(tx) =>
                router.push({ pathname: "/transaction/[id]", params: { id: tx.id } })
              }
              onLongPress={confirmDelete}
            />
          </View>
        )}
        ListEmptyComponent={renderEmpty()}
        // Pull down to reload from the server.
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void load({ pullToRefresh: true })}
            tintColor={Colors.primaryLight}
          />
        }
      />
    </SafeAreaView>
  );
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: Spacing.md,
    gap: 14,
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
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: Spacing.xl,
    flexGrow: 1,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  titleText: {
    flex: 1,
  },
  dayCardRow: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.xs,
  },
  dayCardFirst: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.xs,
  },
  dayCardLast: {
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
    paddingBottom: Spacing.xs,
  },
  dayCardDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
});
