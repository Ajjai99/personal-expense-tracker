import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import Card from "@/components/ui/card";
import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";

interface InsightCardProps {
  icon: IconName;
  /** Accent for the icon tile. */
  color: string;
  title: string;
  children: ReactNode;
}

/** Card with an icon + heading, used for every section of the Insights screen. */
export default function InsightCard({ icon, color, title, children }: InsightCardProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.iconTile, { backgroundColor: `${color}26` }]}>
          <Ionicons name={icon} size={18} color={color} />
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
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
