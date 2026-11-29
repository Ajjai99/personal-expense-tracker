import { StyleSheet, View, type ViewProps } from "react-native";

import { Colors, Radius, Spacing } from "@/theme";

/** Rounded surface with the app's standard border, used for dashboard tiles and list rows. */
export default function Card({ style, ...props }: ViewProps) {
  return <View style={[styles.card, style]} {...props} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
});
