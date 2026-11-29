import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Card from "@/components/ui/card";
import { Colors, FontSize, Radius, Spacing } from "@/theme";

interface BudgetStatusCardProps {
  onTrack: number;
  total: number;
  onPress: () => void;
}

/** Tappable summary of this month's budgets, e.g. "4 of 5 budgets on track". */
export default function BudgetStatusCard({ onTrack, total, onPress }: BudgetStatusCardProps) {
  const subtitle =
    total === 0 ? "No budgets yet. Set one up" : `${onTrack} of ${total} budgets on track`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Budget status: ${subtitle}`}
      accessibilityHint="Opens your budgets"
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card style={styles.card}>
        <LinearGradient colors={["#39235B", "#241B3B"]} style={styles.iconTile}>
          <MaterialCommunityIcons name="bullseye-arrow" size={24} color={Colors.primaryLight} />
        </LinearGradient>

        <View style={styles.text}>
          <Text style={styles.title}>Budget Status</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        <Ionicons name="chevron-forward" size={21} color={Colors.textSecondary} />
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.8,
  },
  card: {
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
  },
  iconTile: {
    width: 43,
    height: 43,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  text: {
    flex: 1,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: "700",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    marginTop: 5,
  },
});
