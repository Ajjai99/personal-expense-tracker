import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";

interface EmptyStateProps {
  icon: IconName;
  title: string;
  message?: string;
}

/** Centred icon + title + hint shown when a list or screen has nothing to show. */
export default function EmptyState({ icon, title, message }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={36} color={Colors.textMuted} />
      <Text style={styles.title}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
    textAlign: "center",
  },
  message: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    textAlign: "center",
  },
});
