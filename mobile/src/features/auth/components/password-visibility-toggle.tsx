import { Ionicons } from "@expo/vector-icons";
import { Pressable } from "react-native";

import { Colors } from "@/theme";

interface PasswordVisibilityToggleProps {
  visible: boolean;
  onToggle: () => void;
}

/** Eye icon placed inside a password field to show or hide what was typed. */
export default function PasswordVisibilityToggle({
  visible,
  onToggle,
}: PasswordVisibilityToggleProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={visible ? "Hide password" : "Show password"}
      hitSlop={8}
      onPress={onToggle}
    >
      <Ionicons
        name={visible ? "eye-outline" : "eye-off-outline"}
        size={21}
        color={Colors.icon}
      />
    </Pressable>
  );
}
