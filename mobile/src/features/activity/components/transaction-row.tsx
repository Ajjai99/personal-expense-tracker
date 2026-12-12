import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import CategoryIcon from "@/components/ui/category-icon";
import { Colors, FontSize, Radius, Shadow, Spacing } from "@/theme";
import type { Transaction } from "@/types/finance";

import { describeTransaction, type TransactionLookups } from "../describe-transaction";

interface TransactionRowProps extends TransactionLookups {
  transaction: Transaction;
  /** Tap: open the transaction for editing. */
  onPress?: (transaction: Transaction) => void;
  /** Long press: quick actions (delete). */
  onLongPress?: (transaction: Transaction) => void;
  /** Show the day ("Today", "4 Dec") instead of the time, for lists not grouped by day. */
  showDate?: boolean;
  /**
   * "card": its own white card (Home). "plain": no background, for rows that
   * sit together inside one day card (Transactions).
   */
  variant?: "card" | "plain";
}

/**
 * One expense in a list (Transactions tab, recent expenses on Home): category icon, merchant, details and amount.
 * Memoised because long lists re-render often while searching.
 */
function TransactionRow({
  transaction,
  onPress,
  onLongPress,
  showDate = false,
  variant = "card",
  ...lookups
}: TransactionRowProps) {
  const { icon, color, subtitle, amountText } = describeTransaction(transaction, lookups, {
    showDate,
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${transaction.merchant}, ${subtitle}, ${amountText}${
        transaction.isRecurring ? ", recurring" : ""
      }`}
      accessibilityHint="Opens it for editing. Long press to delete."
      onPress={onPress ? () => onPress(transaction) : undefined}
      onLongPress={onLongPress ? () => onLongPress(transaction) : undefined}
      style={({ pressed }) => [
        styles.row,
        variant === "card" && styles.card,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.iconTile, { backgroundColor: `${color}26` }]}>
        <CategoryIcon name={icon} size={24} color={color} />
      </View>

      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text style={styles.merchant} numberOfLines={1}>
            {transaction.merchant}
          </Text>
          {transaction.isRecurring && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Recurring</Text>
            </View>
          )}
        </View>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      <Text style={styles.amount}>{amountText}</Text>
    </Pressable>
  );
}

export default memo(TransactionRow);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: 14,
  },
  card: {
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
    ...Shadow.card,
  },
  pressed: {
    backgroundColor: Colors.surfaceElevated,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  details: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  merchant: {
    flexShrink: 1,
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.charcoal,
  },
  badgeText: {
    color: Colors.lemon,
    fontSize: FontSize.xs,
    fontWeight: "700",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginTop: 2,
  },
  amount: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
