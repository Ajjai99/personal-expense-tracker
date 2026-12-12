import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import CategoryIcon from "@/components/ui/category-icon";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { Paise } from "@/types/finance";
import { formatMoney } from "@/utils/format";

import type { BudgetSuggestion } from "../onboarding-logic";

interface BudgetsStepProps {
  rows: BudgetSuggestion[];
  monthlyLimit: Paise | null;
  onToggle: (categoryId: string) => void;
  onLimitChange: (categoryId: string, text: string) => void;
}

/** Step 2: tick the categories to budget and adjust the suggested monthly limits. */
export default function BudgetsStep({ rows, monthlyLimit, onToggle, onLimitChange }: BudgetsStepProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.lead}>
        {monthlyLimit !== null
          ? `Your ${formatMoney(monthlyLimit)} limit, split across categories as a starting ` +
            "point. Adjust or untick anything."
          : "Tick the categories you want to keep an eye on and enter a monthly limit."}
      </Text>

      {rows.map((row) => (
        <View key={row.categoryId} style={[styles.row, row.selected && styles.rowSelected]}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={`Budget for ${row.name}`}
            accessibilityState={{ checked: row.selected }}
            hitSlop={6}
            onPress={() => onToggle(row.categoryId)}
            style={styles.toggle}
          >
            <Ionicons
              name={row.selected ? "checkbox" : "square-outline"}
              size={22}
              color={row.selected ? Colors.primaryLight : Colors.icon}
            />
            <View style={[styles.iconTile, { backgroundColor: `${row.color}26` }]}>
              <CategoryIcon name={row.icon} size={20} color={row.color} />
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {row.name}
            </Text>
          </Pressable>

          <View style={styles.amountBox}>
            <Text style={styles.currency}>₹</Text>
            <TextInput
              value={row.limitText}
              onChangeText={(text) => onLimitChange(row.categoryId, text)}
              placeholder="0"
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel={`${row.name} monthly limit in rupees`}
              keyboardType="decimal-pad"
              maxLength={10}
              style={styles.amountInput}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  lead: {
    color: Colors.textSoft,
    fontSize: FontSize.md,
    lineHeight: 20,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.sm,
    paddingLeft: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  rowSelected: {
    borderColor: `${Colors.primaryLight}66`,
  },
  toggle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minWidth: 0,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    flexShrink: 1,
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  amountBox: {
    flexDirection: "row",
    alignItems: "center",
    width: 110,
    height: 40,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surfaceTranslucent,
  },
  currency: {
    color: Colors.textSecondary,
    fontSize: FontSize.base,
    marginRight: 2,
  },
  amountInput: {
    flex: 1,
    height: "100%",
    color: Colors.text,
    fontSize: FontSize.base,
    textAlign: "right",
  },
});
