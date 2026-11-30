import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Card from "@/components/ui/card";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";

interface GettingStartedCardProps {
  /** Hide the budget suggestion once at least one budget exists. */
  hasBudgets: boolean;
}

interface Action {
  icon: IconName;
  title: string;
  subtitle: string;
  href: "/add-expense" | "/budgets";
}

/**
 * Shown on the Dashboard while there are no transactions yet, so a new
 * account sees clear next steps instead of a page of zeros.
 */
export default function GettingStartedCard({ hasBudgets }: GettingStartedCardProps) {
  const router = useRouter();

  const actions: Action[] = [
    {
      icon: "add-circle-outline",
      title: "Add your first transaction",
      subtitle: "An expense, your salary or a transfer",
      href: "/add-expense",
    },
    ...(hasBudgets
      ? []
      : [
          {
            icon: "pie-chart-outline",
            title: "Set a monthly budget",
            subtitle: "See how much is left to spend",
            href: "/budgets",
          } satisfies Action,
        ]),
  ];

  return (
    <Card style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        Get started
      </Text>
      <Text style={styles.lead}>Your charts and totals appear here as you add transactions.</Text>

      {actions.map((action) => (
        <Pressable
          key={action.href}
          accessibilityRole="button"
          accessibilityLabel={`${action.title}. ${action.subtitle}`}
          onPress={() => router.push(action.href)}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <View style={styles.iconTile}>
            <Ionicons name={action.icon} size={20} color={Colors.primaryLight} />
          </View>
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>{action.title}</Text>
            <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.icon} />
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderColor: `${Colors.primaryLight}55`,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
  lead: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginBottom: Spacing.xs,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceElevated,
  },
  pressed: {
    opacity: 0.75,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${Colors.primary}26`,
  },
  actionText: {
    flex: 1,
  },
  actionTitle: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  actionSubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: 1,
  },
});
