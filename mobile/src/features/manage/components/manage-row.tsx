import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import CategoryIcon from "@/components/ui/category-icon";
import { Colors, FontSize, Radius, Shadow, Spacing } from "@/theme";
import type { CategoryIconName } from "@/types/finance";

interface ManageRowProps {
  icon: CategoryIconName;
  /** Accent for the icon tile. */
  color: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
}

/** Tappable list row with an icon tile, title, optional subtitle and a chevron. */
export default function ManageRow({ icon, color, title, subtitle, onPress }: ManageRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityHint="Opens it for editing"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.iconTile, { backgroundColor: `${color}26` }]}>
        <CategoryIcon name={icon} size={22} color={color} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
    ...Shadow.card,
  },
  pressed: {
    backgroundColor: Colors.surfaceElevated,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: 2,
  },
});
