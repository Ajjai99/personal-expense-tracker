import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import Card from "@/components/ui/card";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";

interface InsightCardProps {
  icon: IconName;
  title: string;
  children: ReactNode;
}

/** White card with a charcoal-and-lemon icon tile and a heading, used for each Insights section. */
export default function InsightCard({ icon, title, children }: InsightCardProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconTile}>
          <Ionicons name={icon} size={17} color={Colors.lemon} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: 22,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm + 2,
    backgroundColor: Colors.charcoal,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
