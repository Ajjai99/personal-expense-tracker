import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Colors, FontSize, Gradients, Shadow, Spacing } from "@/theme";
import type { MonthlyLimitProgress } from "@/store/selectors";
import { formatMoney } from "@/utils/format";

interface MonthlyLimitCardProps {
  /** This month against the limit, or null when no limit is set. */
  progress: MonthlyLimitProgress | null;
  onPress: () => void;
}

/**
 * Charcoal card with this month's spending against the limit. The amount left
 * is lemon; the bar runs from lavender into lemon and grows in when shown.
 * Without a limit it invites the user to set one.
 */
export default function MonthlyLimitCard({ progress, onPress }: MonthlyLimitCardProps) {
  const ratio = progress?.ratio ?? 0;

  const fill = useSharedValue(0);
  useEffect(() => {
    fill.set(
      withTiming(Math.max(0, Math.min(ratio, 1)), {
        duration: 700,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [fill, ratio]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));

  if (!progress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Set a monthly spending limit"
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.header}>
          <View style={styles.iconTile}>
            <Ionicons name="flag-outline" size={20} color={Colors.onCharcoal} />
          </View>
          <View style={styles.text}>
            <Text style={styles.title}>Monthly limit</Text>
            <Text style={styles.detail}>
              No limit yet · <Text style={styles.amount}>Set one</Text>
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.onCharcoalMuted} />
        </View>
      </Pressable>
    );
  }

  const { limit, remaining } = progress;
  const isOver = remaining < 0;
  const title = isOver
    ? `Over your ${formatMoney(limit)} limit`
    : `Left of ${formatMoney(limit)} this month`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${formatMoney(Math.abs(remaining))}`}
      accessibilityHint="Opens your monthly limit"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <View style={styles.iconTile}>
          <Ionicons name="flag-outline" size={20} color={Colors.onCharcoal} />
        </View>
        <View style={styles.text}>
          <Text style={styles.title}>Monthly limit</Text>
          <Text style={styles.detail}>
            <Text style={[styles.amount, isOver && styles.amountOver]}>
              {formatMoney(Math.abs(remaining))}
            </Text>
            {isOver ? ` over your ${formatMoney(limit)} limit` : ` left of ${formatMoney(limit)}`}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={Colors.onCharcoalMuted} />
      </View>

      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle]}>
          <LinearGradient
            colors={isOver ? [Colors.danger, Colors.danger] : Gradients.limit}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradient}
          />
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
    paddingVertical: Spacing.lg,
    paddingHorizontal: 18,
    borderRadius: 24,
    backgroundColor: Colors.charcoal,
    ...Shadow.raised,
  },
  pressed: {
    opacity: 0.9,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
  },
  title: {
    color: Colors.onCharcoal,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  detail: {
    color: Colors.onCharcoalMuted,
    fontSize: FontSize.md,
    marginTop: 2,
  },
  amount: {
    color: Colors.lemon,
    fontWeight: "700",
  },
  amountOver: {
    color: Colors.dangerOnCharcoal,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.charcoalTrack,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 4,
    overflow: "hidden",
  },
  gradient: {
    flex: 1,
  },
});
