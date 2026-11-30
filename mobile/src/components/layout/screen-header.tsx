import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";

interface ScreenHeaderProps {
  title: string;
  /** Overrides the default back behaviour (see `useGoBack`). */
  onBack?: () => void;
  /** Optional action on the right, e.g. a delete button. */
  right?: ReactNode;
}

/**
 * Goes back if there is history, otherwise to the dashboard. Covers screens
 * opened directly from a link or after a reload, where there is no history.
 */
export function useGoBack() {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/dashboard");
  };
}

/** Back arrow + title for stack screens that hide the native header. */
export default function ScreenHeader({ title, onBack, right }: ScreenHeaderProps) {
  const goBack = useGoBack();

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={10}
        onPress={onBack ?? goBack}
        style={styles.backButton}
      >
        <Ionicons name="arrow-back" size={24} color={Colors.text} />
      </Pressable>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  backButton: {
    padding: 2,
  },
  title: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.xl,
    fontWeight: "700",
  },
});
