import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader, { useGoBack } from "@/components/layout/screen-header";
import FormError from "@/components/ui/form-error";
import GradientButton from "@/components/ui/gradient-button";
import IconInput from "@/components/ui/icon-input";
import PasswordVisibilityToggle from "@/features/auth/components/password-visibility-toggle";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/features/auth/validation";
import { toApiError } from "@/services/api-error";
import { useAuthStore } from "@/store/auth-store";
import { Colors, FontSize, Radius, Spacing } from "@/theme";

import { type PasswordFormValues, validatePasswordChange } from "../profile-validation";

const EMPTY: PasswordFormValues = { currentPassword: "", newPassword: "", confirmPassword: "" };

/** One password field's label and autofill settings. */
const FIELDS: {
  key: keyof PasswordFormValues;
  label: string;
  isNew: boolean;
}[] = [
  { key: "currentPassword", label: "Current password", isNew: false },
  { key: "newPassword", label: "New password", isNew: true },
  { key: "confirmPassword", label: "Confirm new password", isNew: true },
];

/**
 * Change Password (signed in): current password + new password twice.
 * On success every other device is signed out; this one stays signed in.
 */
export default function ChangePasswordScreen() {
  const goBack = useGoBack();
  const changePassword = useAuthStore((state) => state.changePassword);

  const [values, setValues] = useState<PasswordFormValues>(EMPTY);
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function setField(key: keyof PasswordFormValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  async function handleSubmit() {
    const problem = validatePasswordChange(values);
    if (problem) {
      setError(problem);
      return;
    }

    setIsSaving(true);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      Alert.alert(
        "Password changed",
        "Use your new password next time you log in. Other devices have been signed out.",
      );
      goBack();
    } catch (submitError) {
      setError(toApiError(submitError).message);
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader title="Change password" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.notice}>
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primaryLight} />
            <Text style={styles.noticeText}>
              Changing your password signs you out on all other devices. Use at least{" "}
              {PASSWORD_MIN_LENGTH} characters.
            </Text>
          </View>

          {FIELDS.map((field) => (
            <View key={field.key} style={styles.field}>
              <Text style={styles.label}>{field.label}</Text>
              <IconInput
                icon="lock-closed-outline"
                value={values[field.key]}
                onChangeText={(text) => setField(field.key, text)}
                placeholder={field.label}
                accessibilityLabel={field.label}
                secureTextEntry={!showPasswords}
                autoCapitalize="none"
                autoCorrect={false}
                // Lets password managers fill the old one and suggest/save the new one.
                autoComplete={field.isNew ? "new-password" : "current-password"}
                textContentType={field.isNew ? "newPassword" : "password"}
                maxLength={PASSWORD_MAX_LENGTH}
                // One toggle (on the first field) shows/hides all three.
                accessory={
                  field.key === "currentPassword" ? (
                    <PasswordVisibilityToggle
                      visible={showPasswords}
                      onToggle={() => setShowPasswords((visible) => !visible)}
                    />
                  ) : undefined
                }
              />
            </View>
          ))}

          <FormError message={error} />
          <GradientButton
            label="Change password"
            onPress={() => void handleSubmit()}
            loading={isSaving}
            style={styles.submit}
          />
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
  notice: {
    flexDirection: "row",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: `${Colors.primary}1A`,
    borderWidth: 1,
    borderColor: `${Colors.primary}40`,
  },
  noticeText: {
    flex: 1,
    color: Colors.textSoft,
    fontSize: FontSize.sm,
  },
  field: {
    gap: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "600",
  },
  submit: {
    marginTop: Spacing.sm,
  },
});
