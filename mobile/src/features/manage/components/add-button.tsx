import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";

interface AddButtonProps {
  label: string;
  onPress: () => void;
}

/** Dashed "+ Add …" button at the end of a management list. */
export default function AddButton({ label, onPress }: AddButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons name="add" size={20} color={Colors.primaryLight} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    height: 52,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.primaryLight,
    marginTop: Spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    color: Colors.primaryLight,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
