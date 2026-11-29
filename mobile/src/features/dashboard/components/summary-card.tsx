import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Card from "@/components/ui/card";
import { Colors, FontSize, Spacing } from "@/theme";
import type { IconName, Paise } from "@/types/finance";
import { formatMoney } from "@/utils/format";
import { clampPercent } from "@/utils/percent";

interface SummaryCardProps {
  title: string;
  amount: Paise;
  icon: IconName;
  /** Accent used for the icon tile and progress bar. */
  color: string;
  /** Progress bar fill, 0–100 (values outside are clamped). */
  progress: number;
  /** Also colour the amount with `color` (used for Net, to show over/under spending). */
  tintAmount?: boolean;
}

/** Small tile with an amount and a progress bar (Income / Expenses / Savings). */
export default function SummaryCard({
  title,
  amount,
  icon,
  color,
  progress,
  tintAmount = false,
}: SummaryCardProps) {
  return (
    <Card
      style={styles.card}
      accessible
      accessibilityLabel={`${title}: ${formatMoney(amount)}`}
    >
      <View style={styles.header}>
        <View style={[styles.iconTile, { backgroundColor: `${color}25` }]}>
          <Ionicons name={icon} size={16} color={color} />
        </View>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      </View>

      {/* Shrinks long amounts (e.g. yearly totals) instead of truncating them. */}
      <Text
        style={[styles.amount, tintAmount && { color }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {formatMoney(amount)}
      </Text>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${clampPercent(progress)}%`, backgroundColor: color },
          ]}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  iconTile: {
    width: 23,
    height: 23,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: Colors.textSoft,
    fontSize: FontSize.xxs,
    fontWeight: "600",
    flexShrink: 1,
  },
  amount: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "800",
    marginTop: 9,
    marginBottom: 10,
  },
  progressTrack: {
    height: 5,
    borderRadius: 5,
    backgroundColor: Colors.progressTrack,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
  },
});
