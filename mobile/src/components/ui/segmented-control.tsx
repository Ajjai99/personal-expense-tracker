import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { Colors, ControlHeight, FontSize } from "@/theme";

export interface SegmentOption<T extends string> {
  label: string;
  value: T;
  icon?: ComponentProps<typeof Ionicons>["name"];
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** "md" for full-height controls (auth), "sm" for compact ones (period picker). */
  size?: "md" | "sm";
  style?: StyleProp<ViewStyle>;
}

export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  style,
}: SegmentedControlProps<T>) {
  const compact = size === "sm";

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.container, compact && styles.containerCompact, style]}
    >
      {options.map((option) => {
        const active = option.value === value;
        const color = active ? Colors.textOnLight : Colors.textSoft;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              active && styles.segmentActive,
              pressed && !active && styles.pressed,
            ]}
          >
            {option.icon && (
              <Ionicons
                name={option.icon}
                size={compact ? 14 : 16}
                color={color}
              />
            )}
            <Text
              style={[
                styles.label,
                compact && styles.labelCompact,
                { color },
                active && styles.labelActive,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    height: ControlHeight,
    padding: 4,
    borderRadius: ControlHeight / 2,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: "rgba(45, 46, 63, 0.65)",
  },
  containerCompact: {
    height: 42,
    padding: 3,
    borderRadius: 21,
    borderColor: Colors.border,
  },
  segment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: ControlHeight / 2,
  },
  segmentActive: {
    backgroundColor: Colors.selected,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontSize: FontSize.base,
    fontWeight: "500",
  },
  labelCompact: {
    fontSize: FontSize.sm,
  },
  labelActive: {
    fontWeight: "700",
  },
});
