import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { Colors, FontSize, Spacing } from "@/theme";
import { formatMoney } from "@/utils/format";

import type { CategorySlice } from "@/store/selectors";
import type { Paise } from "@/types/finance";

interface CategoryDonutProps {
  total: Paise;
  categories: CategorySlice[];
}

/*
 * The donut is drawn as one SVG circle per category. Each circle shows only
 * its own arc by using a dash pattern (`strokeDasharray`) the length of its
 * share, offset (`strokeDashoffset`) to where the previous category ended.
 */
const SIZE = 116;
const CENTER = SIZE / 2;
const STROKE_WIDTH = 13;
const RADIUS = 43;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Small gap between arcs so neighbouring colours don't blur together. */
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

/** Donut chart of spending by category, with the total in the middle and a legend of amounts. */
export default function CategoryDonut({ total, categories }: CategoryDonutProps) {
  const segments = toSegments(categories);
  const summary = categories.map((c) => `${c.name} ${c.percentage}%`).join(", ");

  return (
    <View style={styles.container}>
      <View
        style={styles.chartWrapper}
        accessible
        accessibilityLabel={`Spent ${formatMoney(total)}. ${summary || "No spending yet."}`}
      >
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          {/* Grey track behind the coloured arcs */}
          <Circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            stroke={Colors.surfaceElevated}
            strokeWidth={STROKE_WIDTH}
            fill="none"
          />

          {segments.map((category) => {
            const arcLength = (category.percentage / 100) * CIRCUMFERENCE - SEGMENT_GAP;
            const startOffset = -(category.start / 100) * CIRCUMFERENCE;

            return (
              <Circle
                key={category.id}
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                stroke={category.color}
                strokeWidth={STROKE_WIDTH}
                strokeDasharray={`${Math.max(arcLength, 0)} ${CIRCUMFERENCE}`}
                strokeDashoffset={startOffset}
                strokeLinecap="butt"
                // Start at 12 o'clock instead of SVG's default 3 o'clock.
                transform={`rotate(-90 ${CENTER} ${CENTER})`}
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
          <Text style={styles.emptyText}>No spending this month.</Text>
        )}
        {categories.map((item) => (
          <View
            key={item.id}
            style={styles.legendRow}
            accessible
            accessibilityLabel={`${item.name}, ${formatMoney(item.amount)}, ${item.percentage}%`}
          >
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />

            <Text style={styles.legendName}>{item.name}</Text>

            <Text style={styles.legendAmount}>{formatMoney(item.amount)}</Text>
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
    width: SIZE,
    height: SIZE,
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
    marginLeft: Spacing.lg,
    gap: 7,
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
    borderRadius: 4,
    marginRight: 8,
  },

  legendName: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: "600",
    flex: 1,
  },

  legendAmount: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: "700",
  },
});
