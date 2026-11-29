import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";

export type QuickAction = "scan" | "voice" | "upload";

const ACTIONS: { id: QuickAction; label: string; icon: IconName }[] = [
  { id: "scan", label: "Scan Receipt", icon: "scan-outline" },
  { id: "voice", label: "Voice", icon: "mic-outline" },
  { id: "upload", label: "Upload", icon: "image-outline" },
];

interface QuickActionsProps {
  onPress: (action: QuickAction, label: string) => void;
}

/**
 * Shortcut tiles for filling the form automatically. Planned to use Azure AI
 * Document Intelligence for receipts; the screen decides what pressing one does.
 */
export default function QuickActions({ onPress }: QuickActionsProps) {
  return (
    <View style={styles.row}>
      {ACTIONS.map((action) => (
        <Pressable
          key={action.id}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={() => onPress(action.id, action.label)}
          style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
        >
          <Ionicons name={action.icon} size={20} color={Colors.text} />
          <Text style={styles.label}>{action.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  tile: {
    flex: 1,
    height: 60,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    color: Colors.text,
    fontSize: FontSize.sm,
  },
});
