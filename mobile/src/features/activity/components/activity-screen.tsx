import { useRouter } from "expo-router";
import { useState } from "react";
import { RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ErrorState, LoadingState } from "@/components/ui/data-state";
import EmptyState from "@/components/ui/empty-state";
import { toApiError } from "@/services/api-error";
import { showDialog } from "@/store/dialog-store";
import { useFinanceStore } from "@/store/finance-store";
import {
  filterTransactions,
  groupByDay,
  type TransactionFilter,
} from "@/store/transaction-list";
import { Colors, Spacing } from "@/theme";
import type { Transaction } from "@/types/finance";

import ActivityToolbar from "./activity-toolbar";
import DaySectionHeader from "./day-section-header";
import TransactionRow from "./transaction-row";

/**
 * Activity tab: every transaction, newest first, grouped by day.
 * Users can search, filter by type, pull to refresh, tap a row to edit it
 * and long-press a row to delete it.
 */
export default function ActivityScreen() {
  const router = useRouter();
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useFinanceStore((state) => state.categories);
  const accounts = useFinanceStore((state) => state.accounts);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);
  const status = useFinanceStore((state) => state.status);
  const error = useFinanceStore((state) => state.error);
  const isRefreshing = useFinanceStore((state) => state.isRefreshing);
  const load = useFinanceStore((state) => state.load);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TransactionFilter>("all");
  // Reference time for "Today" / "Yesterday" labels, fixed while the tab is mounted.
  const [now] = useState(() => new Date());

  // Lookup tables so each row can find its category/accounts in O(1).
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const accountById = new Map(accounts.map((account) => [account.id, account]));

  const visible = filterTransactions(transactions, categories, { query, filter });
  const sections = groupByDay(visible, now);
  const isFiltering = query.trim() !== "" || filter !== "all";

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
        title="No transactions yet"
        message="Tap + to add your first expense."
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Activity
        </Text>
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
        renderItem={({ item }) => (
          <TransactionRow
            transaction={item}
            category={item.categoryId ? categoryById.get(item.categoryId) : undefined}
            account={accountById.get(item.accountId)}
            toAccount={item.toAccountId ? accountById.get(item.toAccountId) : undefined}
            onPress={(tx) => router.push({ pathname: "/transaction/[id]", params: { id: tx.id } })}
            onLongPress={confirmDelete}
          />
        )}
        ItemSeparatorComponent={RowSeparator}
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

/** Vertical gap between rows (cheaper than margins on every row). */
function RowSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "800",
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    flexGrow: 1,
  },
  separator: {
    height: Spacing.sm,
  },
});
