import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Gradients, Spacing } from "@/theme";

interface DashboardHeaderProps {
  /** User's display name; the first letter is used for the avatar. */
  name: string;
  /** Shows the red dot on the bell. Keep false until notifications exist. */
  hasUnreadNotifications?: boolean;
  onNotificationsPress: () => void;
}

/** Avatar, greeting and notification bell at the top of the dashboard. */
export default function DashboardHeader({
  name,
  hasUnreadNotifications = false,
  onNotificationsPress,
}: DashboardHeaderProps) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <View style={styles.container}>
      <LinearGradient colors={Gradients.accent} style={styles.avatar}>
        <Text style={styles.avatarText}>{initial}</Text>
      </LinearGradient>

      <View style={styles.greeting}>
        <Text style={styles.title} accessibilityRole="header">
          Hi, {name} 👋
        </Text>
        <Text style={styles.subtitle}>Here&apos;s your financial summary</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          hasUnreadNotifications ? "Notifications, unread items" : "Notifications"
        }
        hitSlop={4}
        onPress={onNotificationsPress}
        style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
      >
        <Ionicons name="notifications-outline" size={22} color={Colors.text} />
        {hasUnreadNotifications && <View style={styles.unreadDot} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  avatarText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  greeting: {
    flex: 1,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    marginTop: Spacing.xs,
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.8,
  },
  unreadDot: {
    position: "absolute",
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.danger,
    right: 9,
    top: 8,
  },
});
