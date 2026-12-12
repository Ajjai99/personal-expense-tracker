import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";

interface BigNumberProps {
  value: string;
  caption: string;
  /** Optional colour for the value (e.g. green/red for good/bad). */
  color?: string;
  /** Light text for use on a charcoal card. */
  onDark?: boolean;
}

/** Large headline figure with a caption underneath, e.g. "₹26,000 / projected by 30 Nov". */
export default function BigNumber({ value, caption, color, onDark = false }: BigNumberProps) {
  return (
    <View style={styles.container}>
      <Text style={[styles.value, { color: color ?? (onDark ? Colors.onCharcoal : Colors.text) }]}>
        {value}
      </Text>
      <Text style={[styles.caption, onDark && styles.captionOnDark]}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 2,
    marginBottom: Spacing.xs,
  },
  value: {
    fontSize: 30,
    letterSpacing: -0.6,
    fontWeight: "800",
  },
  caption: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
  captionOnDark: {
    color: Colors.onCharcoalMuted,
  },
});
