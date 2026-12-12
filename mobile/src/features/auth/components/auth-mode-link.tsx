import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Spacing } from "@/theme";

import type { AuthMode } from "../types";

/** Footer text per screen: a prompt plus a link to the other auth mode. */
const COPY: Record<AuthMode, { prompt: string; link: string }> = {
  login: { prompt: "New here?", link: "Create an account" },
  register: { prompt: "Already have an account?", link: "Log in" },
};

interface AuthModeLinkProps {
  mode: AuthMode;
  onPress: () => void;
}

/** "New here? Create an account" style link shown at the bottom of the form. */
export default function AuthModeLink({ mode, onPress }: AuthModeLinkProps) {
  const { prompt, link } = COPY[mode];

  return (
    <View style={styles.container}>
      <Text style={styles.prompt}>{prompt} </Text>
      <Pressable accessibilityRole="link" hitSlop={8} onPress={onPress}>
        <Text style={styles.link}>{link}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: "auto",
    paddingTop: Spacing.xl,
  },
  prompt: {
    color: Colors.textSecondary,
    fontSize: FontSize.base,
  },
  link: {
    color: Colors.primaryLight,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
