import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { Colors, FontSize } from "@/theme";
import { formatMoney } from "@/utils/format";

import type { CategorySlice } from "@/store/selectors";
import type { Paise } from "@/types/finance";

interface SpendingDonutProps {
  total: Paise;
  categories: CategorySlice[];
}

const RADIUS = 43;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SEGMENT_GAP = 2.5;

/** Pairs each category with the cumulative percentage at which its arc starts. */
function toSegments(categories: CategorySlice[]) {
  return categories.reduce<(CategorySlice & { start: number })[]>(
    (segments, category) => {
      const previous = segments[segments.length - 1];
      const start = previous ? previous.start + previous.percentage : 0;
      return [...segments, { ...category, start }];
    },
    [],
  );
}

export default function SpendingDonut({
  total,
  categories,
}: SpendingDonutProps) {
  const segments = toSegments(categories);

  return (
    <View style={styles.container}>
      <View style={styles.chartWrapper}>
        <Svg width={116} height={116} viewBox="0 0 116 116">
          <Circle
            cx="58"
            cy="58"
            r={RADIUS}
            stroke={Colors.surfaceElevated}
            strokeWidth="13"
            fill="none"
          />

          {segments.map((category) => {
            const segmentLength =
              (category.percentage / 100) * CIRCUMFERENCE - SEGMENT_GAP;
            const offset = -(category.start / 100) * CIRCUMFERENCE;

            return (
              <Circle
                key={category.id}
                cx="58"
                cy="58"
                r={RADIUS}
                fill="none"
                stroke={category.color}
                strokeWidth="13"
                strokeDasharray={`${segmentLength} ${CIRCUMFERENCE}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
                rotation="-90"
                origin="58, 58"
              />
            );
          })}
        </Svg>

        <View style={styles.centerText}>
          <Text style={styles.centerLabel}>Spent</Text>
          <Text style={styles.centerAmount}>{formatMoney(total)}</Text>
        </View>
      </View>

      <View style={styles.legend}>
        {categories.length === 0 && (
          <Text style={styles.emptyText}>No spending in this period yet.</Text>
        )}
        {categories.map((item) => (
          <View key={item.id} style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />

            <Text style={styles.legendName}>{item.name}</Text>

            <Text style={styles.legendPercent}>{item.percentage}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  chartWrapper: {
    width: 116,
    height: 116,
    alignItems: "center",
    justifyContent: "center",
  },

  centerText: {
    position: "absolute",
    alignItems: "center",
  },

  centerLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.xxs,
  },

  centerAmount: {
    color: Colors.text,
    fontSize: FontSize.sm,
    fontWeight: "800",
    marginTop: 3,
  },

  legend: {
    flex: 1,
    marginLeft: 13,
    gap: 9,
  },

  emptyText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
  },

  legendRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
    marginRight: 8,
  },

  legendName: {
    color: Colors.text,
    fontSize: FontSize.xs,
    flex: 1,
  },

  legendPercent: {
    color: Colors.textSoft,
    fontSize: FontSize.xs,
    fontWeight: "600",
  },
});
