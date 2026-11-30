import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { Paise } from "@/types/finance";
import { formatFullDate } from "@/utils/date";
import { formatMoney } from "@/utils/format";

interface ThisMonthStepProps {
  /** Known monthly income, or null if the income step was skipped. */
  monthlyIncome: Paise | null;
  /** When this month's salary arrived, or null if payday is still ahead. */
  salaryDate: Date | null;
  addSalary: boolean;
  onToggleSalary: () => void;
}

/** Step 3: optionally record this month's salary so the dashboard has real data. */
export default function ThisMonthStep({
  monthlyIncome,
  salaryDate,
  addSalary,
  onToggleSalary,
}: ThisMonthStepProps) {
  const canAddSalary = monthlyIncome !== null && salaryDate !== null;

  return (
    <View style={styles.container}>
      <Text style={styles.lead}>
        {canAddSalary
          ? "Already received this month's salary? Add it so your dashboard shows real numbers."
          : "You're nearly done. Your dashboard fills up as you add income and expenses."}
      </Text>

      {canAddSalary && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: addSalary }}
          accessibilityLabel={`Add this month's salary of ${formatMoney(monthlyIncome)}`}
          onPress={onToggleSalary}
          style={[styles.card, addSalary && styles.cardSelected]}
        >
          <Ionicons
            name={addSalary ? "checkbox" : "square-outline"}
            size={24}
            color={addSalary ? Colors.primaryLight : Colors.icon}
          />
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>Add salary of {formatMoney(monthlyIncome)}</Text>
            <Text style={styles.cardSubtitle}>
              Received {formatFullDate(salaryDate)} · marked as recurring
            </Text>
          </View>
        </Pressable>
      )}

      <View style={styles.tip}>
        <Ionicons name="add-circle-outline" size={20} color={Colors.primaryLight} />
        <Text style={styles.tipText}>
          Tap the purple + button anytime to add an expense, income or transfer.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  lead: {
    color: Colors.textSoft,
    fontSize: FontSize.base,
    lineHeight: 22,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cardSelected: {
    borderColor: `${Colors.primaryLight}66`,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  cardSubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  tip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: `${Colors.primary}14`,
  },
  tipText: {
    flex: 1,
    color: Colors.textSoft,
    fontSize: FontSize.sm,
  },
});
