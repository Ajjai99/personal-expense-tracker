import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Shadow, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";

interface DashboardHeaderProps {
  /** Today's date, e.g. "Sat, 6 Dec". */
  dateLabel: string;
  /** Shows the red dot on the bell. Keep false until notifications exist. */
  hasUnreadNotifications?: boolean;
  onSettingsPress: () => void;
  onNotificationsPress: () => void;
}

/** Settings button, today's date and the notification bell. */
export default function DashboardHeader({
  dateLabel,
  hasUnreadNotifications = false,
  onSettingsPress,
  onNotificationsPress,
}: DashboardHeaderProps) {
  return (
    <View style={styles.container}>
      <CircleButton icon="settings-outline" label="Settings" onPress={onSettingsPress} />

      <View style={styles.dateChip} accessible accessibilityLabel={`Today, ${dateLabel}`}>
        <Ionicons name="calendar-outline" size={17} color={Colors.text} />
        <Text style={styles.date}>{dateLabel}</Text>
      </View>

      <CircleButton
        icon="notifications-outline"
        label={hasUnreadNotifications ? "Notifications, unread items" : "Notifications"}
        onPress={onNotificationsPress}
      >
        {hasUnreadNotifications && <View style={styles.unreadDot} />}
      </CircleButton>
    </View>
  );
}

interface CircleButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  children?: ReactNode;
}

/** White round button used in screen headers. */
function CircleButton({ icon, label, onPress, children }: CircleButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.circle, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={21} color={Colors.text} />
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.card,
  },
  pressed: {
    opacity: 0.8,
  },
  dateChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  date: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
  unreadDot: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.danger,
    right: 11,
    top: 10,
  },
});
