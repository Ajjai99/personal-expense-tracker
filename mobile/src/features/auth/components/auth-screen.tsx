import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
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
import { SafeAreaView } from "react-native-safe-area-context";

import FormError from "@/components/ui/form-error";
import GradientButton from "@/components/ui/gradient-button";
import IconInput from "@/components/ui/icon-input";
import SegmentedControl, { type SegmentOption } from "@/components/ui/segmented-control";
import { useAuthStore } from "@/store/auth-store";
import { showDialog } from "@/store/dialog-store";
import { Colors, FontSize, Gradients, Spacing } from "@/theme";

import type { AuthCredentials, AuthMode } from "../types";
import { useAuthForm } from "../use-auth-form";
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
} from "../validation";
import AuthModeLink from "./auth-mode-link";
import BrandHeader from "./brand-header";
import PasswordVisibilityToggle from "./password-visibility-toggle";
import SocialSignIn, { type SocialProvider } from "./social-sign-in";

const MODE_OPTIONS: SegmentOption<AuthMode>[] = [
  { label: "Login", value: "login" },
  { label: "Register", value: "register" },
];

const ROUTES: Record<AuthMode, "/(auth)/login" | "/(auth)/register"> = {
  login: "/(auth)/login",
  register: "/(auth)/register",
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
 *  - logo / social / footer    → small components in this folder
 */
export default function AuthScreen({ mode }: AuthScreenProps) {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const isLogin = mode === "login";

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

  function handleForgotPassword() {
    showDialog(
      "Forgot password",
      "Password reset isn't available yet. Please contact support to reset your password.",
    );
  }

  function handleSocialSignIn(provider: SocialProvider) {
    showDialog(
      `${provider} sign-in`,
      "This sign-in option will be introduced in a future release.",
    );
  }

  const passwordToggle = (
    <PasswordVisibilityToggle
      visible={showPassword}
      onToggle={() => setShowPassword((visible) => !visible)}
    />
  );

  return (
    <LinearGradient colors={Gradients.screen} locations={[0, 0.55, 1]} style={styles.flex}>
      {/* Decorative purple glow along the bottom edge. */}
      <LinearGradient
        pointerEvents="none"
        colors={["transparent", "rgba(109, 40, 217, 0.12)", "rgba(76, 29, 149, 0.30)"]}
        style={styles.bottomGlow}
      />

      <SafeAreaView style={styles.flex} edges={["top", "left", "right"]}>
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
              <BrandHeader />

              <SegmentedControl
                options={MODE_OPTIONS}
                value={mode}
                onChange={switchMode}
                style={styles.segment}
              />

              <View style={styles.form}>
                {/* Name is only collected when creating an account. */}
                {!isLogin && (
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
                )}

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

                {!isLogin && (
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
                )}

                {isLogin && (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={handleForgotPassword}
                    style={styles.forgotPassword}
                  >
                    <Text style={styles.linkText}>Forgot password?</Text>
                  </Pressable>
                )}

                <FormError message={error} />

                <GradientButton
                  label={isLogin ? "Login" : "Create Account"}
                  onPress={submit}
                  loading={isSubmitting}
                  style={styles.submitButton}
                />
              </View>

              {isLogin && <SocialSignIn onPress={handleSocialSignIn} />}

              <AuthModeLink
                mode={mode}
                onPress={() => switchMode(isLogin ? "register" : "login")}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  bottomGlow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 27,
    paddingTop: Spacing.md,
    paddingBottom: 35,
  },
  // Caps the width on tablets / web so the form doesn't stretch edge to edge.
  content: {
    width: "100%",
    maxWidth: 430,
    alignSelf: "center",
  },
  segment: {
    marginTop: Spacing.xxl,
  },
  form: {
    marginTop: 29,
    gap: 15,
  },
  forgotPassword: {
    alignSelf: "flex-end",
    marginTop: -3,
    marginBottom: 3,
  },
  linkText: {
    color: Colors.primaryLight,
    fontSize: FontSize.md,
    fontWeight: "600",
  },
  submitButton: {
    marginTop: 5,
  },
});
