import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";

interface BigNumberProps {
  value: string;
  caption: string;
  /** Optional colour for the value (e.g. green/red for good/bad). */
  color?: string;
}

/** Large headline figure with a caption underneath, e.g. "₹26,000 / projected by 30 Nov". */
export default function BigNumber({ value, caption, color = Colors.text }: BigNumberProps) {
  return (
    <View style={styles.container}>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.caption}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 2,
    marginBottom: Spacing.xs,
  },
  value: {
    fontSize: 26,
    fontWeight: "800",
  },
  caption: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
});
