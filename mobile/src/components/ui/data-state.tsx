import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";

import EmptyState from "./empty-state";

/** Centred spinner shown while a screen's data loads for the first time. */
export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={Colors.primaryLight} size="large" />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

/** Shown when data couldn't be loaded, with a button to try again. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <View style={styles.center}>
      <EmptyState icon="cloud-offline-outline" title="Couldn't load your data" message={message} />
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
      >
        <Text style={styles.retryText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
  retry: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    marginTop: -Spacing.xxl,
  },
  pressed: {
    opacity: 0.7,
  },
  retryText: {
    color: Colors.primaryLight,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
