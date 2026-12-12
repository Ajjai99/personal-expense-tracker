import { StyleSheet, Text, View } from "react-native";

import Chip from "@/components/ui/chip";
import { Colors, FontSize, Spacing } from "@/theme";
import type { Category } from "@/types/finance";

interface CategoryPickerProps {
  categories: Category[];
  selectedId?: string;
  onSelect: (categoryId: string) => void;
  /** Shows a "+ New" chip at the end for creating a category on the spot. */
  onCreate?: () => void;
}

/** "Category" label followed by wrapping chips; exactly one can be selected. */
export default function CategoryPicker({
  categories,
  selectedId,
  onSelect,
  onCreate,
}: CategoryPickerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label} accessibilityRole="header">
        Category
      </Text>
      <View style={styles.chips}>
        {categories.map((category) => (
          <Chip
            key={category.id}
            label={category.name}
            icon={category.icon}
            selected={category.id === selectedId}
            onPress={() => onSelect(category.id)}
          />
        ))}
        {onCreate && <Chip label="New" icon="add-circle-outline" onPress={onCreate} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  label: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
});
