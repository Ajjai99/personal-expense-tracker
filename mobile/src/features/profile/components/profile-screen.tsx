import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Card from "@/components/ui/card";
import ManageRow from "@/features/manage/components/manage-row";
import { useAuthStore } from "@/store/auth-store";
import { showDialog } from "@/store/dialog-store";
import { Colors, FontSize, Gradients, Radius, Spacing } from "@/theme";

/**
 * Profile tab: who is signed in, account settings (profile, password),
 * money settings (accounts, categories), log out, and a separate
 * "Delete account" link.
 */
export default function ProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const initial = user?.name.trim().charAt(0).toUpperCase() || "?";

  function confirmLogout() {
    showDialog("Log out", "You'll need to log in again to see your data.", [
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
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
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

        <Section title="Account">
          <ManageRow
            icon="person-outline"
            color={Colors.blue}
            title="Edit profile"
            subtitle="Name and email"
            onPress={() => router.push("/edit-profile")}
          />
          <ManageRow
            icon="key-outline"
            color={Colors.orange}
            title="Change password"
            subtitle="Signs out your other devices"
            onPress={() => router.push("/change-password")}
          />
        </Section>

        <Section title="Money">
          <ManageRow
            icon="card-outline"
            color={Colors.primaryLight}
            title="Accounts"
            subtitle="Bank accounts, cards and cash"
            onPress={() => router.push("/accounts")}
          />
          <ManageRow
            icon="pricetags-outline"
            color={Colors.teal}
            title="Categories"
            subtitle="Expense and income categories"
            onPress={() => router.push("/categories")}
          />
        </Section>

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

        {/* Kept apart from everything else and styled as a quiet link on purpose. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete account"
          accessibilityHint="Opens a screen to permanently delete your account and data"
          onPress={() => router.push("/delete-account")}
          style={styles.deleteLink}
        >
          <Text style={styles.deleteLinkText}>Delete account</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Small uppercase heading followed by a group of rows. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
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
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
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
  deleteLink: {
    alignSelf: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  deleteLinkText: {
    color: Colors.textMuted,
    fontSize: FontSize.md,
    textDecorationLine: "underline",
  },
  logoutText: {
    color: Colors.danger,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
