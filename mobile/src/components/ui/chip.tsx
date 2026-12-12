import { Pressable, StyleSheet, Text } from "react-native";

import CategoryIcon, { type CategoryIconName } from "@/components/ui/category-icon";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import { selectionFeedback } from "@/utils/haptics";

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** A category icon, drawn in Phosphor duotone. */
  icon?: CategoryIconName;
}

/** Pill-shaped toggle used for category pickers and list filters; selected is charcoal with lemon text. */
export default function Chip({ label, selected = false, onPress, icon }: ChipProps) {
  const color = selected ? Colors.lemon : Colors.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={
        onPress
          ? () => {
              if (!selected) selectionFeedback();
              onPress();
            }
          : undefined
      }
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      {icon && <CategoryIcon name={icon} size={18} color={color} />}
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
    height: 38,
    paddingHorizontal: Spacing.lg + 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surface,
  },
  selected: {
    backgroundColor: Colors.charcoal,
    borderColor: Colors.charcoal,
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
