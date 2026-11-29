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

interface CashFlowChartProps {
  /** Values in paise. */
  data: SeriesPoint[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

export default function CashFlowChart({
  data,
  selectedIndex,
  onSelect,
}: CashFlowChartProps) {
  if (data.length < 2) {
    return null;
  }

  const width = 340;
  const height = 150;
  const chartTop = 27;
  const chartBottom = 133;

  const values = data.map((point) => point.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const range = Math.max(maxValue - minValue, 1);

  const points = data.map((point, index) => ({
    x: 8 + (index / (data.length - 1)) * 324,
    y:
      chartBottom -
      ((point.value - minValue) / range) * (chartBottom - chartTop),
  }));

  // Smooth cubic curves between the chart points.
  let linePath = `M ${points[0].x} ${points[0].y}`;

  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1];
    const current = points[index];

    const controlX = previous.x + (current.x - previous.x) * 0.5;

    linePath +=
      ` C ${controlX} ${previous.y},` +
      ` ${controlX} ${current.y},` +
      ` ${current.x} ${current.y}`;
  }

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  const areaPath =
    `${linePath} ` +
    `L ${lastPoint.x} ${height} ` +
    `L ${firstPoint.x} ${height} Z`;

  const activeIndex = Math.min(Math.max(selectedIndex, 0), data.length - 1);

  const activePoint = points[activeIndex];
  const activeData = data[activeIndex];

  return (
    <View style={styles.container}>
      <View style={styles.tooltip}>
        <Text style={styles.tooltipText}>
          {activeData.label} · {formatMoney(activeData.value)}
        </Text>
      </View>

      <Svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
      >
        <Defs>
          <SvgGradient id="cashGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#A855F7" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#7134D9" stopOpacity="0.02" />
          </SvgGradient>
        </Defs>

        {/* Gradient-filled chart area */}
        <Path d={areaPath} fill="url(#cashGradient)" />

        {/* Main chart line */}
        <Path
          d={linePath}
          fill="none"
          stroke="#B47AFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active point indicator */}
        <Line
          x1={activePoint.x}
          y1={activePoint.y}
          x2={activePoint.x}
          y2={height}
          stroke="#A855F7"
          strokeWidth="1"
          strokeDasharray="4 5"
          opacity={0.6}
        />

        {/* Interactive chart points */}
        {points.map((point, index) => (
          <Circle
            key={`${data[index].label}-${index}`}
            cx={point.x}
            cy={point.y}
            r={index === activeIndex ? 6 : 4}
            fill={index === activeIndex ? "#E3C9FF" : "#A855F7"}
            stroke="#913FFF"
            strokeWidth={index === activeIndex ? 2 : 0}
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

  tooltip: {
    alignSelf: "flex-end",
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: 15,
    paddingHorizontal: 11,
    paddingVertical: 5,
    marginBottom: 2,
  },

  tooltipText: {
    color: Colors.text,
    fontSize: FontSize.xxs,
    fontWeight: "600",
  },
});
