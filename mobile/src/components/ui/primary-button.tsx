import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { Colors, ControlHeight, FontSize, Shadow } from "@/theme";
import { tapFeedback } from "@/utils/haptics";

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Shows a spinner instead of the label and blocks presses (e.g. while a request runs). */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Primary call-to-action: a charcoal pill with lemon text. */
export default function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  style,
}: PrimaryButtonProps) {
  const isInactive = disabled || loading;

  function handlePress() {
    tapFeedback();
    onPress();
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={Colors.lemon} />
      ) : (
        <Text style={styles.label}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: ControlHeight,
    borderRadius: ControlHeight / 2,
    backgroundColor: Colors.charcoal,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.raised,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    color: Colors.lemon,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
});
