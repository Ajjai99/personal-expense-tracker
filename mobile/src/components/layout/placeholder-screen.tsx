import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";

interface PlaceholderScreenProps {
  title: string;
  subtitle?: string;
}

/** Temporary body for screens that are routed but not yet designed/built. */
export default function PlaceholderScreen({ title, subtitle }: PlaceholderScreenProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.xl + 4,
    fontWeight: "700",
  },
  subtitle: {
    color: Colors.textSecondary,
    marginTop: Spacing.md,
    textAlign: "center",
  },
});
