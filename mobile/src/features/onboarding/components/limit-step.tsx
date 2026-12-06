import { StyleSheet, Text, View } from "react-native";

import IconInput from "@/components/ui/icon-input";
import { Colors, FontSize, Spacing } from "@/theme";

interface LimitStepProps {
  userName: string;
  limitText: string;
  onLimitChange: (text: string) => void;
}

/** Step 1: the most the user wants to spend in a month. */
export default function LimitStep({ userName, limitText, onLimitChange }: LimitStepProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.lead}>
        Welcome, {userName}! Set a monthly spending limit and we&apos;ll show how much is left as
        you go. It&apos;s optional and can be changed later in Profile.
      </Text>

      <Text style={styles.label}>Monthly spending limit (₹)</Text>
      <IconInput
        icon="flag-outline"
        value={limitText}
        onChangeText={onLimitChange}
        placeholder="e.g. 30000"
        accessibilityLabel="Monthly spending limit in rupees"
        keyboardType="decimal-pad"
        maxLength={12}
      />
      <Text style={styles.hint}>The most you&apos;d like to spend in a calendar month.</Text>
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
