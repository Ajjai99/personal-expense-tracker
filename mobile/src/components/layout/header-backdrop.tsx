import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native";

import { Gradients } from "@/theme";

interface HeaderBackdropProps {
  /** How far down the lavender wash reaches before fading into the background. */
  height?: number;
}

/**
 * Electric-lavender wash behind the top of a screen. Render it first inside
 * the screen's root view; it sits behind the content and ignores touches.
 */
export default function HeaderBackdrop({ height = 320 }: HeaderBackdropProps) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={Gradients.header}
      locations={[0, 0.55, 1]}
      style={[styles.backdrop, { height }]}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
});
