import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useToastStore } from "@/store/toast-store";
import { Colors, FontSize, Radius, Spacing } from "@/theme";

/** How long a toast stays visible. */
const VISIBLE_MS = 2800;

/**
 * Renders the current toast near the top of the screen and hides it after a
 * few seconds (or when tapped). Mounted once, in the root layout.
 */
export default function Toast() {
  const message = useToastStore((state) => state.message);
  const id = useToastStore((state) => state.id);
  const hide = useToastStore((state) => state.hide);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, id, hide]);

  if (!message) return null;

  return (
    <Pressable
      onPress={hide}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityHint="Tap to dismiss"
      style={[styles.toast, { top: insets.top + Spacing.sm }]}
    >
      <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
      <Text style={styles.text}>{message}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: `${Colors.success}55`,
    backgroundColor: Colors.surfaceElevated,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  text: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
});
