import {
  AntDesign,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import GradientButton from "@/components/ui/gradient-button";
import IconInput from "@/components/ui/icon-input";
import SegmentedControl, {
  type SegmentOption,
} from "@/components/ui/segmented-control";
import { Colors, FontSize, Gradients, Radius, Spacing } from "@/theme";

type AuthMode = "login" | "register";

interface AuthScreenProps {
  mode: AuthMode;
}

const modeOptions: SegmentOption<AuthMode>[] = [
  { label: "Login", value: "login" },
  { label: "Register", value: "register" },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen({ mode }: AuthScreenProps) {
  const router = useRouter();
  const isLogin = mode === "login";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const navigateTo = (screen: AuthMode) => {
    if (screen === mode) return;
    router.replace(screen === "login" ? "/(auth)/login" : "/(auth)/register");
  };

  const handleSubmit = () => {
    if (!isLogin && !name.trim()) {
      Alert.alert("Required", "Please enter your name.");
      return;
    }

    if (!email.trim() || !password) {
      Alert.alert("Required", "Please enter your email and password.");
      return;
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      Alert.alert(
        "Invalid password",
        "Password must contain at least 8 characters.",
      );
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      Alert.alert("Password mismatch", "Your passwords do not match.");
      return;
    }

    if (isLogin) {
      // Temporary navigation for frontend development.
      // Real authentication will be connected to FastAPI later.
      router.replace("/(tabs)/dashboard");
      return;
    }

    Alert.alert(
      "Registration UI ready",
      "Registration will be connected to our FastAPI backend soon.",
    );
  };

  const handleComingSoon = (provider: string) => {
    Alert.alert(
      `${provider} sign-in`,
      "This authentication option will be introduced in a future release.",
    );
  };

  const passwordToggle = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={showPassword ? "Hide password" : "Show password"}
      hitSlop={8}
      onPress={() => setShowPassword((visible) => !visible)}
    >
      <Ionicons
        name={showPassword ? "eye-outline" : "eye-off-outline"}
        size={21}
        color={Colors.icon}
      />
    </Pressable>
  );

  return (
    <LinearGradient
      colors={Gradients.screen}
      locations={[0, 0.55, 1]}
      style={styles.flex}
    >
      {/* Decorative bottom glow */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          "transparent",
          "rgba(109, 40, 217, 0.12)",
          "rgba(76, 29, 149, 0.30)",
        ]}
        style={styles.bottomGlow}
      />

      <SafeAreaView style={styles.flex} edges={["top", "left", "right"]}>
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
              {/* Brand logo */}
              <View style={styles.brandSection}>
                <View style={styles.logoArea}>
                  <View style={styles.logoGlow} />

                  <View style={styles.coin}>
                    <Text style={styles.coinText}>₹</Text>
                  </View>

                  <LinearGradient
                    colors={["#A855F7", "#7538E8", "#5425C9"]}
                    style={styles.wallet}
                  >
                    <MaterialCommunityIcons
                      name="wallet-outline"
                      size={72}
                      color="#F6ECFF"
                    />
                    <View style={styles.walletFlap} />
                    <View style={styles.walletButton} />
                  </LinearGradient>
                </View>

                <Text style={styles.brandTitle}>
                  Expense <Text style={styles.brandAccent}>Tracker</Text>
                </Text>
                <Text style={styles.tagline}>Track · Budget · Save</Text>
              </View>

              <SegmentedControl
                options={modeOptions}
                value={mode}
                onChange={navigateTo}
                style={styles.segment}
              />

              {/* Form */}
              <View style={styles.form}>
                {!isLogin && (
                  <IconInput
                    icon="person-outline"
                    value={name}
                    onChangeText={setName}
                    placeholder="Full name"
                    autoCapitalize="words"
                    autoComplete="name"
                    textContentType="name"
                  />
                )}

                <IconInput
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                />

                <IconInput
                  icon="lock-closed-outline"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  textContentType={isLogin ? "password" : "newPassword"}
                  accessory={passwordToggle}
                />

                {!isLogin && (
                  <IconInput
                    icon="lock-closed-outline"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm password"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                  />
                )}

                {isLogin && (
                  <Pressable
                    style={styles.forgotContainer}
                    onPress={() =>
                      Alert.alert(
                        "Forgot password",
                        "Password reset functionality will be implemented with the backend.",
                      )
                    }
                  >
                    <Text style={styles.linkText}>Forgot password?</Text>
                  </Pressable>
                )}

                <GradientButton
                  label={isLogin ? "Login" : "Create Account"}
                  onPress={handleSubmit}
                  style={styles.primaryButton}
                />
              </View>

              {/* Social login options */}
              {isLogin && (
                <>
                  <View style={styles.dividerContainer}>
                    <View style={styles.divider} />
                    <Text style={styles.dividerText}>or continue with</Text>
                    <View style={styles.divider} />
                  </View>

                  <View style={styles.socialContainer}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.socialButton,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => handleComingSoon("Google")}
                    >
                      <AntDesign name="google" size={20} color="#4285F4" />
                      <Text style={styles.socialText}>Continue with Google</Text>
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [
                        styles.socialButton,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => handleComingSoon("Apple")}
                    >
                      <Ionicons name="logo-apple" size={23} color={Colors.text} />
                      <Text style={styles.socialText}>Continue with Apple</Text>
                    </Pressable>
                  </View>
                </>
              )}

              {/* Bottom navigation link */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  {isLogin
                    ? "Don't have an account? "
                    : "Already have an account? "}
                </Text>
                <Pressable onPress={() => navigateTo(isLogin ? "register" : "login")}>
                  <Text style={[styles.linkText, styles.footerLink]}>
                    {isLogin ? "Sign Up" : "Login"}
                  </Text>
                </Pressable>
              </View>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 27,
    paddingTop: Spacing.md,
    paddingBottom: 35,
  },
  content: {
    width: "100%",
    maxWidth: 430,
    alignSelf: "center",
  },
  pressed: {
    opacity: 0.75,
  },

  // Brand
  brandSection: {
    alignItems: "center",
  },
  logoArea: {
    height: 182,
    width: 170,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
  },
  logoGlow: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "#7134DA",
    opacity: 0.12,
  },
  wallet: {
    width: 102,
    height: 76,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#BA85FF",
    elevation: 12,
    shadowColor: "#963FFF",
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 3 },
  },
  walletFlap: {
    position: "absolute",
    right: -4,
    top: 32,
    width: 31,
    height: 23,
    backgroundColor: "#7844E3",
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "#C5A2FF",
  },
  walletButton: {
    position: "absolute",
    right: 3,
    top: 39,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#D9C4FF",
  },
  coin: {
    position: "absolute",
    zIndex: 2,
    top: 12,
    width: 39,
    height: 39,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.orange,
    borderWidth: 3,
    borderColor: "#FFCF67",
    shadowColor: "#F59E0B",
    shadowOpacity: 0.65,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  coinText: {
    color: Colors.text,
    fontSize: FontSize.xl,
    fontWeight: "bold",
  },
  brandTitle: {
    color: Colors.text,
    fontSize: FontSize.xxl,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  brandAccent: {
    color: Colors.primaryLight,
  },
  tagline: {
    color: Colors.textSoft,
    fontSize: 14,
    marginTop: 7,
    letterSpacing: 0.2,
  },

  // Form
  segment: {
    marginTop: Spacing.xxl,
  },
  form: {
    marginTop: 29,
    gap: 15,
  },
  forgotContainer: {
    alignSelf: "flex-end",
    marginTop: -3,
    marginBottom: 3,
  },
  linkText: {
    color: Colors.primaryLight,
    fontSize: FontSize.md,
    fontWeight: "600",
  },
  primaryButton: {
    marginTop: 5,
  },

  // Social
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 22,
    gap: 13,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.borderStrong,
  },
  dividerText: {
    color: Colors.textSoft,
    fontSize: FontSize.md,
  },
  socialContainer: {
    gap: Spacing.md,
  },
  socialButton: {
    height: 50,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: "#68687A",
    backgroundColor: "rgba(28, 29, 42, 0.7)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 11,
  },
  socialText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "600",
  },

  // Footer
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 23,
    marginBottom: Spacing.md,
  },
  footerText: {
    color: Colors.textSoft,
    fontSize: FontSize.md,
  },
  footerLink: {
    fontWeight: "700",
  },
  bottomGlow: {
    position: "absolute",
    bottom: 0,
    height: 120,
    left: 0,
    right: 0,
  },
});
