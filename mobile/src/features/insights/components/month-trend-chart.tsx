import { StyleSheet, Text, View } from "react-native";
import Svg, { Rect } from "react-native-svg";

import { Colors, FontSize, Spacing } from "@/theme";
import { formatCompactMoney, formatMoney } from "@/utils/format";

import type { MonthTotal } from "../insights-logic";

const CHART_HEIGHT = 120;
const BAR_WIDTH = 26;

interface MonthTrendChartProps {
  months: MonthTotal[];
}

/**
 * Bar chart of spending per month. The current (unfinished) month is drawn in
 * the brand colour; earlier months are muted. Each bar is labelled with a
 * short amount, and the whole chart is described for screen readers.
 */
export default function MonthTrendChart({ months }: MonthTrendChartProps) {
  const max = Math.max(...months.map((m) => m.spent), 1);
  const description = months
    .map((m) => `${m.label}${m.isCurrent ? " so far" : ""}: ${formatMoney(m.spent)}`)
    .join(", ");

  return (
    <View accessible accessibilityLabel={`Spending per month. ${description}`}>
      <View style={styles.bars}>
        {months.map((month) => {
          // Small non-zero months still get a visible sliver.
          const height = month.spent > 0 ? Math.max((month.spent / max) * CHART_HEIGHT, 3) : 0;
          return (
            <View key={month.label} style={styles.column}>
              <Text style={styles.value} numberOfLines={1}>
                {month.spent > 0 ? formatCompactMoney(month.spent) : "–"}
              </Text>
              <Svg width={BAR_WIDTH} height={CHART_HEIGHT}>
                <Rect
                  x={0}
                  y={CHART_HEIGHT - height}
                  width={BAR_WIDTH}
                  height={height}
                  rx={6}
                  fill={month.isCurrent ? Colors.primaryLight : `${Colors.primaryLight}55`}
                />
              </Svg>
              <Text style={[styles.label, month.isCurrent && styles.labelCurrent]}>{month.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  column: {
    alignItems: "center",
    gap: Spacing.xs,
    flex: 1,
  },
  value: {
    color: Colors.textSecondary,
    fontSize: FontSize.xxs,
    fontWeight: "600",
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  labelCurrent: {
    color: Colors.text,
    fontWeight: "700",
  },
});
