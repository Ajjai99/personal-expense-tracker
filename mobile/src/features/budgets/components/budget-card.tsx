import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import CategoryIcon, { FALLBACK_CATEGORY_ICON } from "@/components/ui/category-icon";
import ProgressBar from "@/components/ui/progress-bar";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import { formatMoney } from "@/utils/format";

import type { BudgetLine } from "../budget-logic";
import { HEALTH_STYLE } from "../health-style";

interface BudgetCardProps {
  line: BudgetLine;
  onPress: () => void;
}

/** One category budget: icon, status, progress bar and "₹X of ₹Y · ₹Z left". */
export default function BudgetCard({ line, onPress }: BudgetCardProps) {
  const { category, spent, remaining, ratio, health, budget } = line;
  const { color, label } = HEALTH_STYLE[health];
  const name = category?.name ?? "Deleted category";
  const accent = category?.color ?? Colors.lavender;
  const leftText =
    remaining < 0 ? `Over by ${formatMoney(-remaining)}` : `${formatMoney(remaining)} left`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}: ${formatMoney(spent)} of ${formatMoney(budget.limit)} spent, ${leftText}. ${label}.`}
      accessibilityHint="Opens it for editing"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <View style={[styles.iconTile, { backgroundColor: `${accent}26` }]}>
          <CategoryIcon name={category?.icon ?? FALLBACK_CATEGORY_ICON} size={22} color={accent} />
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={[styles.status, { color }]}>
            {label} · {Math.round(ratio * 100)}%
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.icon} />
      </View>

      <ProgressBar value={ratio} color={color} />

      <View style={styles.footer}>
        <Text style={styles.amounts}>
          {formatMoney(spent)} of {formatMoney(budget.limit)}
        </Text>
        <Text style={[styles.left, remaining < 0 && { color: Colors.danger }]}>{leftText}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  pressed: {
    backgroundColor: Colors.surfaceElevated,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  status: {
    fontSize: FontSize.sm,
    fontWeight: "600",
    marginTop: 2,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  amounts: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  left: {
    color: Colors.textSoft,
    fontSize: FontSize.sm,
    fontWeight: "700",
  },
});
