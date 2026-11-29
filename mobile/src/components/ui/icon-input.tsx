import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";

import { Colors, ControlHeight, FontSize, Radius, Spacing } from "@/theme";

interface IconInputProps extends Omit<TextInputProps, "style"> {
  icon: ComponentProps<typeof Ionicons>["name"];
  /** Optional element on the right edge, e.g. a show/hide password toggle. */
  accessory?: ReactNode;
}

export default function IconInput({ icon, accessory, ...inputProps }: IconInputProps) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={21} color={Colors.icon} />
      <TextInput
        placeholderTextColor={Colors.icon}
        style={styles.input}
        {...inputProps}
      />
      {accessory}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: ControlHeight,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surfaceTranslucent,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  input: {
    flex: 1,
    height: "100%",
    color: Colors.text,
    fontSize: FontSize.base,
  },
});
