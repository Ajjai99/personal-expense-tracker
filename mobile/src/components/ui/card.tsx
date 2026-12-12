import { StyleSheet, View, type ViewProps } from "react-native";

import { Colors, Radius, Shadow, Spacing } from "@/theme";

/** White rounded surface with a soft shadow, used for dashboard tiles and list rows. */
export default function Card({ style, ...props }: ViewProps) {
  return <View style={[styles.card, style]} {...props} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    ...Shadow.card,
  },
});
