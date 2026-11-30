import { StyleSheet, Text, View } from "react-native";

import IconInput from "@/components/ui/icon-input";
import FormRow from "@/features/add-transaction/components/form-row";
import { Colors, FontSize, Spacing } from "@/theme";

import { paydayLabel } from "../onboarding-logic";

interface IncomeStepProps {
  userName: string;
  incomeText: string;
  onIncomeChange: (text: string) => void;
  payday: number;
  onPaydayPress: () => void;
}

/** Step 1: monthly take-home income and the day it usually arrives. */
export default function IncomeStep({
  userName,
  incomeText,
  onIncomeChange,
  payday,
  onPaydayPress,
}: IncomeStepProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.lead}>
        Welcome, {userName}! A few quick answers make your dashboard and budgets useful from day
        one. Everything is optional and can be changed later in Profile.
      </Text>

      <Text style={styles.label}>Monthly take-home income (₹)</Text>
      <IconInput
        icon="cash-outline"
        value={incomeText}
        onChangeText={onIncomeChange}
        placeholder="e.g. 50000"
        accessibilityLabel="Monthly income in rupees"
        keyboardType="decimal-pad"
        maxLength={12}
      />
      <Text style={styles.hint}>What reaches your bank account each month, after tax.</Text>

      <Text style={styles.label}>Payday</Text>
      <FormRow icon="calendar-outline" label="Paid on" value={paydayLabel(payday)} onPress={onPaydayPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  lead: {
    color: Colors.textSoft,
    fontSize: FontSize.base,
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "600",
    marginTop: Spacing.sm,
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.sm,
  },
});
