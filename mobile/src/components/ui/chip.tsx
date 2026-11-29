import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: ComponentProps<typeof Ionicons>["name"];
}

/** Pill-shaped toggle used for category pickers and list filters. */
export default function Chip({ label, selected = false, onPress, icon }: ChipProps) {
  const color = selected ? Colors.textOnLight : Colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      {icon && <Ionicons name={icon} size={16} color={color} />}
      <Text style={[styles.label, { color }, selected && styles.labelSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: Spacing.md + 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surface,
  },
  selected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primaryLight,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    fontSize: FontSize.md,
    fontWeight: "500",
  },
  labelSelected: {
    fontWeight: "700",
  },
});
