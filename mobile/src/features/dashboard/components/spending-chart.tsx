import { useId } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Stop,
  LinearGradient as SvgGradient,
} from "react-native-svg";

import type { SeriesPoint } from "@/store/selectors";
import { Colors, FontSize } from "@/theme";
import { formatMoney } from "@/utils/format";

import {
  buildAreaPath,
  buildSmoothLinePath,
  CHART_BOX,
  clampIndex,
  toChartPoints,
} from "../chart-geometry";

/** Invisible radius around each dot that accepts taps (dots alone are too small). */
const TOUCH_RADIUS = 16;

interface SpendingChartProps {
  /** Amount spent in each time slice, in paise, oldest first. */
  data: SeriesPoint[];
  /** What one point covers, e.g. "Spent per day". */
  caption: string;
  /** Index of the highlighted point; out-of-range values are clamped. */
  selectedIndex: number;
  onSelect: (index: number) => void;
}

/**
 * Smooth area chart of spending over the period, with a tooltip for the
 * selected point. Tap any point to select it. Needs at least two points.
 */
export default function SpendingChart({
  data,
  caption,
  selectedIndex,
  onSelect,
}: SpendingChartProps) {
  // Unique gradient id so two charts on one screen never share a definition.
  const gradientId = `spending-gradient-${useId()}`;

  if (data.length < 2) return null;

  const points = toChartPoints(data.map((point) => point.value));
  const linePath = buildSmoothLinePath(points);
  const areaPath = buildAreaPath(linePath, points, CHART_BOX.height);

  const activeIndex = clampIndex(selectedIndex, data.length);
  const activePoint = points[activeIndex];
  const activeData = data[activeIndex];
  const tooltip = `${activeData.label} · ${formatMoney(activeData.value)}`;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.caption}>{caption}</Text>
        <View style={styles.tooltip}>
          <Text style={styles.tooltipText}>{tooltip}</Text>
        </View>
      </View>

      <Svg
        width="100%"
        height={CHART_BOX.height}
        viewBox={`0 0 ${CHART_BOX.width} ${CHART_BOX.height}`}
        preserveAspectRatio="none"
        accessible
        accessibilityLabel={`Spending chart, ${caption.toLowerCase()}. Selected: ${tooltip} spent`}
      >
        <Defs>
          <SvgGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={Colors.purple} stopOpacity="0.55" />
            <Stop offset="1" stopColor={Colors.primaryDark} stopOpacity="0.02" />
          </SvgGradient>
        </Defs>

        {/* Filled area under the line */}
        <Path d={areaPath} fill={`url(#${gradientId})`} />

        {/* The line itself */}
        <Path
          d={linePath}
          fill="none"
          stroke={Colors.primaryLight}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dashed guide from the selected point down to the baseline */}
        <Line
          x1={activePoint.x}
          y1={activePoint.y}
          x2={activePoint.x}
          y2={CHART_BOX.height}
          stroke={Colors.purple}
          strokeWidth="1"
          strokeDasharray="4 5"
          opacity={0.6}
        />

        {points.map((point, index) => {
          const isActive = index === activeIndex;
          return (
            <Circle
              key={`${data[index].label}-${index}`}
              cx={point.x}
              cy={point.y}
              r={isActive ? 6 : 4}
              fill={isActive ? Colors.lavender : Colors.purple}
              stroke={Colors.primary}
              strokeWidth={isActive ? 2 : 0}
            />
          );
        })}

        {/* Transparent, larger circles drawn last so they receive the taps */}
        {points.map((point, index) => (
          <Circle
            key={`touch-${data[index].label}-${index}`}
            cx={point.x}
            cy={point.y}
            r={TOUCH_RADIUS}
            fill="transparent"
            onPress={() => onSelect(index)}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 160,
    marginTop: 4,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  caption: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
  },
  tooltip: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: 15,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  tooltipText: {
    color: Colors.text,
    fontSize: FontSize.xxs,
    fontWeight: "600",
  },
});
