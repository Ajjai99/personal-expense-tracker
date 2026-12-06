import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";
import { formatPercentChange } from "@/utils/percent";

interface TrendBadgeProps {
  /** Whole-number % change in spending: more spending is red, less is green. */
  change: number;
  /** What the change is measured against, e.g. "October" or "last week". */
  comparisonLabel: string;
}

/** Pill such as "↗ +18% vs October", coloured by direction. */
export default function TrendBadge({ change, comparisonLabel }: TrendBadgeProps) {
  const isUp = change > 0;
  const color = isUp ? Colors.danger : Colors.success;
  const text = `${formatPercentChange(change)} vs ${comparisonLabel}`;

  return (
    <View
      style={[styles.badge, { backgroundColor: `${color}22`, borderColor: `${color}40` }]}
      accessible
      accessibilityLabel={`${isUp ? "Up" : "Down"} ${Math.abs(change)} percent vs ${comparisonLabel}`}
    >
      <Ionicons name={isUp ? "trending-up" : "trending-down"} size={12} color={color} />
      <Text style={[styles.text, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
  },
  text: {
    fontSize: FontSize.xxs,
    fontWeight: "700",
    marginLeft: 3,
  },
});
