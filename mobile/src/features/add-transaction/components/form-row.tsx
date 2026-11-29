import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, FontSize, Radius, Spacing } from "@/theme";
import type { IconName } from "@/types/finance";

interface FormRowProps {
  icon: IconName;
  label: string;
  /** Text shown on the right. Ignored when `children` is given. */
  value?: string;
  onPress?: () => void;
  /** Custom right-hand content, e.g. a TextInput. */
  children?: ReactNode;
}

/** Labelled row used for Account / Date / Note on the add-transaction form. */
export default function FormRow({ icon, label, value, onPress, children }: FormRowProps) {
  const content = (
    <>
      <Ionicons name={icon} size={19} color={Colors.icon} />
      <Text style={styles.label}>{label}</Text>
      {children ?? (
        <>
          <Text style={styles.value} numberOfLines={1}>
            {value}
          </Text>
          {onPress && <Ionicons name="chevron-forward" size={18} color={Colors.icon} />}
        </>
      )}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? ""}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    height: 48,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  pressed: {
    backgroundColor: Colors.surfaceElevated,
  },
  label: {
    color: Colors.text,
    fontSize: FontSize.base - 1,
  },
  value: {
    flex: 1,
    textAlign: "right",
    color: Colors.textSoft,
    fontSize: FontSize.md,
  },
});
