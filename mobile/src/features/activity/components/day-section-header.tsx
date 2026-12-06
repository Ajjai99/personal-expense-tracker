import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";
import type { Paise } from "@/types/finance";
import { formatMoney } from "@/utils/format";

interface DaySectionHeaderProps {
  title: string;
  /** Total spent that day. */
  total: Paise;
}

/** "Today ……… ₹6,150" header above each day's transactions. */
export default function DaySectionHeader({ title, total }: DaySectionHeaderProps) {
  return (
    <View style={styles.container} accessibilityRole="header">
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.total}>{formatMoney(total)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  total: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
