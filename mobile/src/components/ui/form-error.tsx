import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";

interface FormErrorProps {
  /** Nothing is rendered when the message is null or empty. */
  message: string | null;
}

/**
 * Inline error banner for forms. Announced by screen readers as soon as it
 * appears, so users who can't see it still hear what went wrong.
 */
export default function FormError({ message }: FormErrorProps) {
  if (!message) return null;

  return (
    <View
      style={styles.container}
      // Read as one element ("alert, <message>") instead of icon + text separately.
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons name="alert-circle" size={18} color={Colors.danger} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: `${Colors.danger}55`,
    backgroundColor: `${Colors.danger}1A`,
  },
  text: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.md,
  },
});
