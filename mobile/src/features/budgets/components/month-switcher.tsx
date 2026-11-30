import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";

interface MonthSwitcherProps {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  /** False on the current month: budgets can't be viewed for the future. */
  canGoNext: boolean;
}

/** "‹  November 2026  ›" control for browsing budgets by month. */
export default function MonthSwitcher({ label, onPrevious, onNext, canGoNext }: MonthSwitcherProps) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        hitSlop={10}
        onPress={onPrevious}
        style={styles.arrow}
      >
        <Ionicons name="chevron-back" size={22} color={Colors.text} />
      </Pressable>

      <Text style={styles.label} accessibilityRole="header">
        {label}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next month"
        accessibilityState={{ disabled: !canGoNext }}
        disabled={!canGoNext}
        hitSlop={10}
        onPress={onNext}
        style={styles.arrow}
      >
        <Ionicons name="chevron-forward" size={22} color={canGoNext ? Colors.text : Colors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  arrow: {
    padding: Spacing.xs,
  },
  label: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
});
