import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { Paise } from "@/types/finance";
import { formatMoney } from "@/utils/format";

interface DaySectionHeaderProps {
  title: string;
  /** Total spent that day. */
  total: Paise;
}

/** "Today ……… ₹6,150" header above each day's transactions; the total is a charcoal pill. */
export default function DaySectionHeader({ title, total }: DaySectionHeaderProps) {
  return (
    <View style={styles.container} accessibilityRole="header">
      <Text style={styles.title}>{title}</Text>
      <View style={styles.totalPill}>
        <Text style={styles.total}>{formatMoney(total)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.lg + 2,
    paddingBottom: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  totalPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.charcoal,
  },
  total: {
    color: Colors.lemon,
    fontSize: FontSize.sm,
    fontWeight: "700",
  },
});
