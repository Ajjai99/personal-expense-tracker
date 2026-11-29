import { Ionicons } from "@expo/vector-icons";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { Account, Category, Transaction } from "@/types/finance";
import { formatTime } from "@/utils/date";
import { formatMoney } from "@/utils/format";

interface TransactionRowProps {
  transaction: Transaction;
  category?: Category;
  account?: Account;
  toAccount?: Account;
  onLongPress?: (transaction: Transaction) => void;
}

function TransactionRow({
  transaction,
  category,
  account,
  toAccount,
  onLongPress,
}: TransactionRowProps) {
  const isTransfer = transaction.type === "transfer";
  const isIncome = transaction.type === "income";

  const color = isTransfer ? Colors.primaryLight : (category?.color ?? Colors.lavender);
  const icon = isTransfer ? "swap-horizontal" : (category?.icon ?? "pricetag-outline");
  const context = isTransfer
    ? `${account?.name ?? "?"} → ${toAccount?.name ?? "?"}`
    : (category?.name ?? "Uncategorised");
  const time = formatTime(new Date(transaction.date));

  const amountText = isTransfer
    ? formatMoney(transaction.amount)
    : `${isIncome ? "+" : "-"}${formatMoney(transaction.amount)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${transaction.merchant}, ${context}, ${time}, ${amountText}`}
      accessibilityHint="Long press for options"
      onLongPress={onLongPress ? () => onLongPress(transaction) : undefined}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.iconTile, { backgroundColor: `${color}26` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>

      <View style={styles.info}>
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
          {context} · {time}
        </Text>
      </View>

      <Text
        style={[
          styles.amount,
          isIncome && styles.amountIncome,
          isTransfer && styles.amountTransfer,
        ]}
      >
        {amountText}
      </Text>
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
  info: {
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
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  amountIncome: {
    color: Colors.success,
  },
  amountTransfer: {
    color: Colors.textSecondary,
  },
});
