import { StyleSheet, View } from "react-native";

import { Colors } from "@/theme";

interface ProgressBarProps {
  /** Filled share, 0–1. Values above 1 show a full bar. */
  value: number;
  color: string;
  height?: number;
}

/** Thin rounded bar, e.g. how much of a budget is used. Decorative for screen readers. */
export default function ProgressBar({ value, color, height = 8 }: ProgressBarProps) {
  const percent = Math.max(0, Math.min(value, 1)) * 100;
  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2 }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <View
        style={[styles.fill, { width: `${percent}%`, backgroundColor: color, borderRadius: height / 2 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: Colors.progressTrack,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
  },
});
