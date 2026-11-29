import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Chip from "@/components/ui/chip";
import IconInput from "@/components/ui/icon-input";
import { useFinanceStore } from "@/store/finance-store";
import {
  filterTransactions,
  groupByDay,
  type TransactionFilter,
} from "@/store/transaction-list";
import { Colors, FontSize, Spacing } from "@/theme";
import type { Transaction } from "@/types/finance";
import { formatSignedMoney } from "@/utils/format";

import TransactionRow from "./transaction-row";

const filters: { label: string; value: TransactionFilter }[] = [
  { label: "All", value: "all" },
  { label: "Expenses", value: "expense" },
  { label: "Income", value: "income" },
  { label: "Recurring", value: "recurring" },
];

export default function ActivityScreen() {
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useFinanceStore((state) => state.categories);
  const accounts = useFinanceStore((state) => state.accounts);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TransactionFilter>("all");
  const [now] = useState(() => new Date());

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const accountById = new Map(accounts.map((a) => [a.id, a]));
  const sections = groupByDay(
    filterTransactions(transactions, categories, { query, filter }),
    now,
  );

  const confirmDelete = (transaction: Transaction) => {
    Alert.alert(transaction.merchant, "Delete this transaction?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteTransaction(transaction.id),
      },
    ]);
  };

  const clearButton = query ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Clear search"
      hitSlop={8}
      onPress={() => setQuery("")}
    >
      <Ionicons name="close-circle" size={19} color={Colors.icon} />
    </Pressable>
  ) : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Activity</Text>

        <IconInput
          icon="search-outline"
          value={query}
          onChangeText={setQuery}
          placeholder="Search merchants, notes, amounts"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="never"
          accessory={clearButton}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {filters.map((item) => (
            <Chip
              key={item.value}
              label={item.label}
              selected={filter === item.value}
              onPress={() => setFilter(item.value)}
            />
          ))}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.listContent}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.total !== 0 && (
              <Text style={[styles.sectionTotal, section.total > 0 && styles.positive]}>
                {formatSignedMoney(section.total)}
              </Text>
            )}
          </View>
        )}
        renderItem={({ item }) => (
          <TransactionRow
            transaction={item}
            category={item.categoryId ? categoryById.get(item.categoryId) : undefined}
            account={accountById.get(item.accountId)}
            toAccount={item.toAccountId ? accountById.get(item.toAccountId) : undefined}
            onLongPress={confirmDelete}
          />
        )}
        ItemSeparatorComponent={RowSeparator}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={36} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>
              {query || filter !== "all" ? "No matching transactions" : "No transactions yet"}
            </Text>
            <Text style={styles.emptyText}>
              {query || filter !== "all"
                ? "Try a different search or filter."
                : "Tap + to add your first expense."}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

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
  filters: {
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    flexGrow: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  sectionTotal: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  positive: {
    color: Colors.success,
  },
  separator: {
    height: Spacing.sm,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: Spacing.sm,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
});
