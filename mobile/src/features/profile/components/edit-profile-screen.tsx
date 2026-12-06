import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader from "@/components/layout/screen-header";
import FormError from "@/components/ui/form-error";
import GradientButton from "@/components/ui/gradient-button";
import IconInput from "@/components/ui/icon-input";
import PasswordVisibilityToggle from "@/features/auth/components/password-visibility-toggle";
import { EMAIL_MAX_LENGTH, normalizeEmail, PASSWORD_MAX_LENGTH } from "@/features/auth/validation";
import { useGoHome } from "@/hooks/use-go-home";
import { toApiError } from "@/services/api-error";
import { useAuthStore } from "@/store/auth-store";
import { Colors, FontSize, Spacing } from "@/theme";
import { paiseToInput, parseRupeesInput } from "@/utils/rupee-input";

import { isEmailChanged, PROFILE_NAME_MAX_LENGTH, validateProfileForm } from "../profile-validation";

/**
 * Edit Profile: change your name, email and monthly spending limit.
 * Changing the email asks for your current password (the field appears only then).
 * After saving, the user is taken to the Dashboard with a confirmation.
 */
export default function EditProfileScreen() {
  const goHome = useGoHome();
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const savedLimit = user?.monthlyLimit ?? null;
  const [limitText, setLimitText] = useState(savedLimit !== null ? paiseToInput(savedLimit) : "");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const currentEmail = user?.email ?? "";
  const emailChanged = isEmailChanged(email, currentEmail);
  // The limit is optional: an empty field means "not set".
  const limitEntered = limitText.trim() !== "";
  const parsedLimit = limitEntered ? parseRupeesInput(limitText, "") : null;
  const limitPaise = parsedLimit && "paise" in parsedLimit ? parsedLimit.paise : null;
  const limitChanged = limitEntered ? limitPaise !== savedLimit : savedLimit !== null;
  const hasChanges = name.trim() !== user?.name || emailChanged || limitChanged;

  /** Updates a field and clears the error, since the user is fixing it. */
  function edit(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      setError(null);
    };
  }

  async function handleSave() {
    const problem = validateProfileForm({ name, email, currentPassword }, currentEmail);
    if (problem) {
      setError(problem);
      return;
    }
    if (parsedLimit && "error" in parsedLimit) {
      setError(`Monthly limit: ${parsedLimit.error}`);
      return;
    }

    setIsSaving(true);
    try {
      // Only send what changed; the password goes along only for an email change.
      await updateProfile({
        name: name.trim(),
        ...(emailChanged ? { email: normalizeEmail(email), currentPassword } : {}),
        // Clearing the field removes the limit (sent as null).
        ...(limitChanged ? { monthlyLimit: limitPaise } : {}),
      });
      goHome("Profile updated");
    } catch (saveError) {
      setError(toApiError(saveError).message);
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader title="Edit profile" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Name</Text>
          <IconInput
            icon="person-outline"
            value={name}
            onChangeText={edit(setName)}
            placeholder="Full name"
            accessibilityLabel="Name"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            maxLength={PROFILE_NAME_MAX_LENGTH}
          />

          <Text style={styles.label}>Email</Text>
          <IconInput
            icon="mail-outline"
            value={email}
            onChangeText={edit(setEmail)}
            placeholder="Email"
            accessibilityLabel="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={EMAIL_MAX_LENGTH}
          />

          {emailChanged && (
            <>
              <Text style={styles.label}>Current password</Text>
              <Text style={styles.hint}>
                For your security, confirm your password to change your email. You&apos;ll use
                the new email to log in.
              </Text>
              <IconInput
                icon="lock-closed-outline"
                value={currentPassword}
                onChangeText={edit(setCurrentPassword)}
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
            </>
          )}

          <Text style={styles.label}>Monthly spending limit (₹)</Text>
          <IconInput
            icon="flag-outline"
            value={limitText}
            onChangeText={edit(setLimitText)}
            placeholder="Optional, e.g. 30000"
            accessibilityLabel="Monthly spending limit in rupees"
            keyboardType="decimal-pad"
            maxLength={12}
          />

          <FormError message={error} />
          <GradientButton
            label="Save changes"
            onPress={() => void handleSave()}
            disabled={!hasChanges}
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
    gap: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "600",
    marginTop: Spacing.sm,
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.sm,
  },
  submit: {
    marginTop: Spacing.md,
  },
});
