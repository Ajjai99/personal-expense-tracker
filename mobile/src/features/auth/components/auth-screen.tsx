import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import HeaderBackdrop from "@/components/layout/header-backdrop";
import FormError from "@/components/ui/form-error";
import IconInput from "@/components/ui/icon-input";
import PrimaryButton from "@/components/ui/primary-button";
import { useAuthStore } from "@/store/auth-store";
import { Colors, FontSize, Shadow, Spacing } from "@/theme";

import type { AuthCredentials, AuthMode } from "../types";
import { useAuthForm } from "../use-auth-form";
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "../validation";
import AuthModeLink from "./auth-mode-link";
import PasswordVisibilityToggle from "./password-visibility-toggle";

const ROUTES: Record<AuthMode, "/(auth)/login" | "/(auth)/register"> = {
  login: "/(auth)/login",
  register: "/(auth)/register",
};

const COPY: Record<AuthMode, { title: string; subtitle: string; submit: string }> = {
  login: {
    title: "Welcome back",
    subtitle: "Log in to see where your money went this month.",
    submit: "Log in",
  },
  register: {
    title: "Create your account",
    subtitle: "Track every rupee by category, with a monthly limit that keeps you on course.",
    submit: "Create account",
  },
};

interface AuthScreenProps {
  mode: AuthMode;
}

/**
 * Shared screen for Login and Register. Each mode has its own route
 * (`(auth)/login.tsx`, `(auth)/register.tsx`) that renders this with `mode`.
 *
 * Responsibilities are split so this file only handles layout:
 *  - form state + submit flow  → `useAuthForm`
 *  - validation rules          → `validation.ts`
 *  - footer link               → `AuthModeLink`
 */
export default function AuthScreen({ mode }: AuthScreenProps) {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const isLogin = mode === "login";
  const copy = COPY[mode];

  const { values, setField, error, isSubmitting, submit } = useAuthForm(
    mode,
    handleAuthenticate,
  );
  const [showPassword, setShowPassword] = useState(false);

  // Refs let the keyboard's "Next" key move focus to the following field.
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmPasswordRef = useRef<TextInputInstance>(null);

  /**
   * Runs after the form passes validation. On success the auth store switches
   * to "signedIn" and the route guards in `app/_layout.tsx` move the user to
   * the dashboard. Errors from the API (e.g. "Incorrect email or password.")
   * are thrown as `ApiError` and shown in the form by `useAuthForm`.
   */
  async function handleAuthenticate(credentials: AuthCredentials) {
    await (isLogin ? login(credentials) : register(credentials));
  }

  /** Switches between the Login and Register routes. */
  function switchMode(next: AuthMode) {
    if (next !== mode) router.replace(ROUTES[next]);
  }

  const passwordToggle = (
    <PasswordVisibilityToggle
      visible={showPassword}
      onToggle={() => setShowPassword((visible) => !visible)}
    />
  );

  return (
    <View style={styles.flex}>
      <HeaderBackdrop height={420} />

      <SafeAreaView style={styles.flex} edges={["top", "left", "right", "bottom"]}>
        {/* Pushes content up on iOS so the keyboard never covers the focused field. */}
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              {isLogin ? (
                <View style={styles.appMark} accessible accessibilityLabel="Expense Tracker">
                  <Ionicons name="wallet-outline" size={30} color={Colors.lemon} />
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back to log in"
                  onPress={() => switchMode("login")}
                  style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
                >
                  <Ionicons name="chevron-back" size={22} color={Colors.text} />
                </Pressable>
              )}

              <Text style={styles.title} accessibilityRole="header">
                {copy.title}
              </Text>
              <Text style={styles.subtitle}>{copy.subtitle}</Text>

              <Animated.View entering={FadeInDown.duration(400)} style={styles.formCard}>
                {/* Name is only collected when creating an account. */}
                {!isLogin && (
                  <Field label="Full name">
                    <IconInput
                      icon="person-outline"
                      value={values.name}
                      onChangeText={(text) => setField("name", text)}
                      placeholder="Full name"
                      autoCapitalize="words"
                      autoComplete="name"
                      textContentType="name"
                      maxLength={NAME_MAX_LENGTH}
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => emailRef.current?.focus()}
                    />
                  </Field>
                )}

                <Field label="Email">
                  <IconInput
                    ref={emailRef}
                    icon="mail-outline"
                    value={values.email}
                    onChangeText={(text) => setField("email", text)}
                    placeholder="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    maxLength={EMAIL_MAX_LENGTH}
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                  />
                </Field>

                <Field
                  label="Password"
                  hint={isLogin ? undefined : `At least ${PASSWORD_MIN_LENGTH} characters`}
                >
                  <IconInput
                    ref={passwordRef}
                    icon="lock-closed-outline"
                    value={values.password}
                    onChangeText={(text) => setField("password", text)}
                    placeholder="Password"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    // Lets password managers fill (login) or suggest (register) a password.
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    textContentType={isLogin ? "password" : "newPassword"}
                    maxLength={PASSWORD_MAX_LENGTH}
                    returnKeyType={isLogin ? "go" : "next"}
                    submitBehavior={isLogin ? "blurAndSubmit" : "submit"}
                    onSubmitEditing={() =>
                      isLogin ? submit() : confirmPasswordRef.current?.focus()
                    }
                    accessory={passwordToggle}
                  />
                </Field>

                {!isLogin && (
                  <Field label="Confirm password">
                    <IconInput
                      ref={confirmPasswordRef}
                      icon="lock-closed-outline"
                      value={values.confirmPassword}
                      onChangeText={(text) => setField("confirmPassword", text)}
                      placeholder="Confirm password"
                      // One toggle controls both fields so they stay consistent.
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="new-password"
                      textContentType="newPassword"
                      maxLength={PASSWORD_MAX_LENGTH}
                      returnKeyType="go"
                      onSubmitEditing={submit}
                    />
                  </Field>
                )}

                <FormError message={error} />

                <PrimaryButton
                  label={copy.submit}
                  onPress={submit}
                  loading={isSubmitting}
                  style={styles.submitButton}
                />
              </Animated.View>

              <AuthModeLink
                mode={mode}
                onPress={() => switchMode(isLogin ? "register" : "login")}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

/** Small label above a field, with an optional hint underneath. */
function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
      {hint && (
        <View style={styles.hintRow}>
          <Ionicons name="checkmark" size={15} color={Colors.success} />
          <Text style={styles.hint}>{hint}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xl,
  },
  // Caps the width on tablets / web so the form doesn't stretch edge to edge.
  content: {
    flex: 1,
    width: "100%",
    maxWidth: 430,
    alignSelf: "center",
  },
  appMark: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: Colors.charcoal,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 4,
    borderBottomColor: Colors.primary,
    ...Shadow.raised,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.card,
  },
  pressed: {
    opacity: 0.75,
  },
  title: {
    marginTop: 28,
    color: Colors.text,
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  subtitle: {
    marginTop: Spacing.sm,
    color: Colors.textSecondary,
    fontSize: FontSize.base,
    lineHeight: 22,
  },
  formCard: {
    marginTop: 28,
    padding: 20,
    gap: Spacing.lg,
    borderRadius: 28,
    backgroundColor: Colors.surface,
    ...Shadow.card,
  },
  field: {
    gap: Spacing.sm,
  },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    fontWeight: "600",
  },
  hintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.md,
  },
  submitButton: {
    marginTop: Spacing.sm,
  },
});
