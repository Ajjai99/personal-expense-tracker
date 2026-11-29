import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { Colors, ControlHeight, FontSize, Gradients, Radius } from "@/theme";

interface GradientButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Shows a spinner instead of the label and blocks presses (e.g. while a request runs). */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Primary call-to-action button with the brand purple gradient. */
export default function GradientButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  style,
}: GradientButtonProps) {
  const isInactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrapper,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <LinearGradient
        colors={Gradients.primary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gradient}
      >
        {loading ? (
          <ActivityIndicator color={Colors.text} />
        ) : (
          <Text style={styles.label}>{label}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: ControlHeight,
    borderRadius: Radius.lg,
    overflow: "hidden",
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.4,
  },
  gradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
});
