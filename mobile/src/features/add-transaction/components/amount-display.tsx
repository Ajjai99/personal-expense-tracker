import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";

import { formatAmountInput } from "../amount-input";

interface AmountDisplayProps {
  /** Raw keypad input, e.g. "1250.5". */
  value: string;
}

/**
 * Large "₹1,250.5|" readout above the keypad. The purple bar mimics a text
 * cursor so it is clear that the keypad types here.
 */
export default function AmountDisplay({ value }: AmountDisplayProps) {
  const formatted = formatAmountInput(value);

  return (
    <View style={styles.container} accessible accessibilityLabel={`Amount ${formatted}`}>
      <View style={styles.row}>
        <Text
          style={[styles.amount, !value && styles.placeholder]}
          numberOfLines={1}
          // Large amounts shrink to fit instead of being cut off.
          adjustsFontSizeToFit
        >
          {formatted}
        </Text>
        <View style={styles.cursor} />
      </View>
      <Text style={styles.hint}>Enter amount</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "100%",
  },
  amount: {
    color: Colors.text,
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1,
    flexShrink: 1,
  },
  placeholder: {
    color: Colors.textSecondary,
  },
  cursor: {
    width: 2,
    height: 38,
    borderRadius: 1,
    backgroundColor: Colors.primary,
  },
  hint: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginTop: 2,
  },
});
