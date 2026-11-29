import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet } from "react-native";

import Chip from "@/components/ui/chip";
import IconInput from "@/components/ui/icon-input";
import type { TransactionFilter } from "@/store/transaction-list";
import { Colors, Spacing } from "@/theme";

const FILTER_OPTIONS: { label: string; value: TransactionFilter }[] = [
  { label: "All", value: "all" },
  { label: "Expenses", value: "expense" },
  { label: "Income", value: "income" },
  { label: "Recurring", value: "recurring" },
];

interface ActivityToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  filter: TransactionFilter;
  onFilterChange: (filter: TransactionFilter) => void;
}

/** Search box plus a horizontally scrollable row of filter chips. */
export default function ActivityToolbar({
  query,
  onQueryChange,
  filter,
  onFilterChange,
}: ActivityToolbarProps) {
  // Our own clear button, because iOS's built-in one doesn't exist on Android.
  const clearButton = query ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Clear search"
      hitSlop={8}
      onPress={() => onQueryChange("")}
    >
      <Ionicons name="close-circle" size={19} color={Colors.icon} />
    </Pressable>
  ) : null;

  return (
    <>
      <IconInput
        icon="search-outline"
        value={query}
        onChangeText={onQueryChange}
        placeholder="Search merchants, notes, amounts"
        accessibilityLabel="Search transactions"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        accessory={clearButton}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {FILTER_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={filter === option.value}
            onPress={() => onFilterChange(option.value)}
          />
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  filters: {
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
});
