import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";
import type { Paise } from "@/types/finance";
import { formatSignedMoney } from "@/utils/format";

interface DaySectionHeaderProps {
  title: string;
  /** Net of the day's income and expenses; hidden when zero (e.g. only transfers). */
  total: Paise;
}

/** "Today ……… -₹6,150" header above each day's transactions. */
export default function DaySectionHeader({ title, total }: DaySectionHeaderProps) {
  return (
    <View style={styles.container} accessibilityRole="header">
      <Text style={styles.title}>{title}</Text>
      {total !== 0 && (
        <Text style={[styles.total, total > 0 && styles.positive]}>
          {formatSignedMoney(total)}
        </Text>
      )}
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
  positive: {
    color: Colors.success,
  },
});
