import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader from "@/components/layout/screen-header";
import FormError from "@/components/ui/form-error";
import IconInput from "@/components/ui/icon-input";
import PasswordVisibilityToggle from "@/features/auth/components/password-visibility-toggle";
import { PASSWORD_MAX_LENGTH } from "@/features/auth/validation";
import { toApiError } from "@/services/api-error";
import { useAuthStore } from "@/store/auth-store";
import { showDialog } from "@/store/dialog-store";
import { useToastStore } from "@/store/toast-store";
import { Colors, FontSize, Radius, Spacing } from "@/theme";

/** What disappears, spelled out so nobody deletes their account by surprise. */
const WHAT_IS_DELETED = [
  "Your profile, email and password",
  "All transactions: expenses, income and transfers",
  "Your accounts, categories and budgets",
  "Your login on every device",
];

/**
 * Delete Account (Profile → Delete account). Permanently erases the account
 * and all its data after the user enters their password and confirms. On
 * success the app signs out and shows Login with a confirmation.
 */
export default function DeleteAccountScreen() {
  const user = useAuthStore((state) => state.user);
  const deleteAccount = useAuthStore((state) => state.deleteAccount);
  const showToast = useToastStore((state) => state.show);

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function handleDeletePress() {
    if (!password) {
      setError("Enter your password to confirm it's you.");
      return;
    }
    showDialog(
      "Delete your account?",
      "All of your data will be erased permanently. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete forever", style: "destructive", onPress: () => void runDelete() },
      ],
    );
  }

  async function runDelete() {
    setIsDeleting(true);
    setError(null);
    try {
      await deleteAccount(password);
      // Signing out flips the route guards: the Login screen shows next.
      showToast("Your account has been deleted");
    } catch (deleteError) {
      setError(toApiError(deleteError).message);
      setIsDeleting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader title="Delete account" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.warning}>
            <Ionicons name="warning-outline" size={22} color={Colors.danger} />
            <Text style={styles.warningTitle}>This permanently deletes {user?.email}</Text>
          </View>

          <View style={styles.list}>
            {WHAT_IS_DELETED.map((item) => (
              <View key={item} style={styles.listRow}>
                <Ionicons name="close-circle-outline" size={18} color={Colors.danger} />
                <Text style={styles.listText}>{item}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.note}>
            Deleted data can&apos;t be recovered. You can register again later with the same email,
            but you&apos;ll start from scratch.
          </Text>

          <Text style={styles.label}>Enter your password to confirm</Text>
          <IconInput
            icon="lock-closed-outline"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setError(null);
            }}
            placeholder="Current password"
            accessibilityLabel="Current password"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            maxLength={PASSWORD_MAX_LENGTH}
            accessory={
              <PasswordVisibilityToggle
                visible={showPassword}
                onToggle={() => setShowPassword((visible) => !visible)}
              />
            }
          />

          <FormError message={error} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete my account"
            accessibilityState={{ busy: isDeleting, disabled: isDeleting }}
            disabled={isDeleting}
            onPress={handleDeletePress}
            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
          >
            {isDeleting ? (
              <ActivityIndicator color={Colors.text} />
            ) : (
              <Text style={styles.deleteText}>Delete my account</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  warning: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: `${Colors.danger}66`,
    backgroundColor: `${Colors.danger}14`,
  },
  warningTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  list: {
    gap: Spacing.sm,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  listText: {
    flex: 1,
    color: Colors.textSoft,
    fontSize: FontSize.md,
  },
  note: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "600",
    marginTop: Spacing.sm,
  },
  deleteButton: {
    height: 53,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.danger,
    marginTop: Spacing.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  deleteText: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
});
