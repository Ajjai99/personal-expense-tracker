import { AntDesign, Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";

export type SocialProvider = "Google" | "Apple";

interface ProviderConfig {
  provider: SocialProvider;
  icon: ReactNode;
}

const PROVIDERS: ProviderConfig[] = [
  { provider: "Google", icon: <AntDesign name="google" size={20} color="#4285F4" /> },
  { provider: "Apple", icon: <Ionicons name="logo-apple" size={23} color={Colors.text} /> },
];

interface SocialSignInProps {
  onPress: (provider: SocialProvider) => void;
}

/**
 * "or continue with" divider followed by one button per social provider.
 * Social sign-in is not in scope yet (auth is email/password only), so
 * the screen decides what pressing a provider does.
 */
export default function SocialSignIn({ onPress }: SocialSignInProps) {
  return (
    <View>
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or continue with</Text>
        <View style={styles.dividerLine} />
      </View>

      <View style={styles.buttons}>
        {PROVIDERS.map(({ provider, icon }) => (
          <Pressable
            key={provider}
            accessibilityRole="button"
            accessibilityLabel={`Continue with ${provider}`}
            onPress={() => onPress(provider)}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            {icon}
            <Text style={styles.buttonText}>Continue with {provider}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 22,
    gap: 13,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.borderStrong,
  },
  dividerText: {
    color: Colors.textSoft,
    fontSize: FontSize.md,
  },
  buttons: {
    gap: Spacing.md,
  },
  button: {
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
  pressed: {
    opacity: 0.75,
  },
  buttonText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
});
