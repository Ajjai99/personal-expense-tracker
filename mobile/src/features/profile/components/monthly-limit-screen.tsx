import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader from "@/components/layout/screen-header";
import FormError from "@/components/ui/form-error";
import IconInput from "@/components/ui/icon-input";
import PrimaryButton from "@/components/ui/primary-button";
import { useGoHome } from "@/hooks/use-go-home";
import { toApiError } from "@/services/api-error";
import { useAuthStore } from "@/store/auth-store";
import { Colors, FontSize, Spacing } from "@/theme";
import { paiseToInput, parseRupeesInput } from "@/utils/rupee-input";

/**
 * Monthly limit: how much the user wants to spend each calendar month in
 * total. Kept apart from Edit profile on purpose: it is a spending setting,
 * not part of who the user is. Opened from the dashboard's limit card and
 * from Account → Monthly limit.
 */
export default function MonthlyLimitScreen() {
  const goHome = useGoHome();
  const savedLimit = useAuthStore((state) => state.user?.monthlyLimit ?? null);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  const [text, setText] = useState(savedLimit !== null ? paiseToInput(savedLimit) : "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function save(limit: number | null, message: string) {
    setIsSaving(true);
    try {
      await updateProfile({ monthlyLimit: limit });
      goHome(message);
    } catch (saveError) {
      setError(toApiError(saveError).message);
      setIsSaving(false);
    }
  }

  function handleSave() {
    const parsed = parseRupeesInput(text, "Enter your monthly limit.");
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    void save(parsed.paise, "Monthly limit saved");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader title="Monthly limit" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.intro}>
            The most you want to spend in a month, across all categories. The dashboard shows how
            much of it is left.
          </Text>

          <Text style={styles.label}>Limit per month (₹)</Text>
          <IconInput
            icon="flag-outline"
            value={text}
            onChangeText={(value) => {
              setText(value);
              setError(null);
            }}
            placeholder="e.g. 30000"
            accessibilityLabel="Monthly spending limit in rupees"
            keyboardType="decimal-pad"
            maxLength={12}
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />

          <FormError message={error} />
          <PrimaryButton
            label="Save limit"
            onPress={handleSave}
            loading={isSaving}
            style={styles.submit}
          />

          {savedLimit !== null && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove limit"
              disabled={isSaving}
              onPress={() => void save(null, "Monthly limit removed")}
              style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
            >
              <Text style={styles.removeText}>Remove limit</Text>
            </Pressable>
          )}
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
  intro: {
    color: Colors.textSecondary,
    fontSize: FontSize.base,
    lineHeight: 21,
    marginBottom: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: "600",
    marginTop: Spacing.sm,
  },
  submit: {
    marginTop: Spacing.md,
  },
  remove: {
    alignSelf: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  pressed: {
    opacity: 0.6,
  },
  removeText: {
    color: Colors.danger,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
});
