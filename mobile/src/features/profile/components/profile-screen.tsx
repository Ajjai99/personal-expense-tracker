import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Card from "@/components/ui/card";
import { useAuthStore } from "@/store/auth-store";
import { Colors, FontSize, Gradients, Radius, Spacing } from "@/theme";

/**
 * Profile tab: who is signed in, and a way to log out.
 * Settings will be added here once the screen is designed.
 */
export default function ProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const initial = user?.name.trim().charAt(0).toUpperCase() || "?";

  function confirmLogout() {
    Alert.alert("Log out", "You'll need to log in again to see your data.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          setIsLoggingOut(true);
          // The route guards send the user to Login once the session is cleared.
          void logout();
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <Text style={styles.title} accessibilityRole="header">
        Profile
      </Text>

      <Card style={styles.userCard}>
        <LinearGradient colors={Gradients.accent} style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </LinearGradient>
        <View style={styles.userText}>
          <Text style={styles.name} numberOfLines={1}>
            {user?.name}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {user?.email}
          </Text>
        </View>
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Log out"
        accessibilityState={{ busy: isLoggingOut }}
        disabled={isLoggingOut}
        onPress={confirmLogout}
        style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
      >
        {isLoggingOut ? (
          <ActivityIndicator color={Colors.danger} />
        ) : (
          <>
            <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
            <Text style={styles.logoutText}>Log out</Text>
          </>
        )}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.lg,
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "800",
    paddingTop: Spacing.sm,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: Colors.text,
    fontSize: FontSize.xl,
    fontWeight: "700",
  },
  userText: {
    flex: 1,
  },
  name: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
  email: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    height: 50,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: `${Colors.danger}66`,
    backgroundColor: `${Colors.danger}14`,
  },
  pressed: {
    opacity: 0.75,
  },
  logoutText: {
    color: Colors.danger,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
