import { Ionicons } from "@expo/vector-icons";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { Transaction } from "@/types/finance";

import { describeTransaction, type AmountTone, type TransactionLookups } from "../describe-transaction";

interface TransactionRowProps extends TransactionLookups {
  transaction: Transaction;
  /** Tap: open the transaction for editing. */
  onPress?: (transaction: Transaction) => void;
  /** Long press: quick actions (delete). */
  onLongPress?: (transaction: Transaction) => void;
}

const AMOUNT_COLORS: Record<AmountTone, string> = {
  income: Colors.success,
  expense: Colors.text,
  neutral: Colors.textSecondary,
};

/**
 * One transaction in the Activity list: category icon, merchant, details and amount.
 * Memoised because long lists re-render often while searching.
 */
function TransactionRow({ transaction, onPress, onLongPress, ...lookups }: TransactionRowProps) {
  const { icon, color, subtitle, amountText, tone } = describeTransaction(transaction, lookups);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${transaction.merchant}, ${subtitle}, ${amountText}${
        transaction.isRecurring ? ", recurring" : ""
      }`}
      accessibilityHint="Opens it for editing. Long press to delete."
      onPress={onPress ? () => onPress(transaction) : undefined}
      onLongPress={onLongPress ? () => onLongPress(transaction) : undefined}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.iconTile, { backgroundColor: `${color}26` }]}>
        <Ionicons name={icon} size={22} color={color} />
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

      <Text style={[styles.amount, { color: AMOUNT_COLORS[tone] }]}>{amountText}</Text>
    </Pressable>
  );
}

export default memo(TransactionRow);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  pressed: {
    backgroundColor: Colors.surfaceElevated,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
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
    fontWeight: "600",
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surfaceElevated,
  },
  badgeText: {
    color: Colors.textSoft,
    fontSize: FontSize.xxs,
    fontWeight: "600",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: 3,
  },
  amount: {
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
