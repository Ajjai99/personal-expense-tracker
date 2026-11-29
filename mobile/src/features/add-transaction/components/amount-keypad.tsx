import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, Radius } from "@/theme";

import type { KeypadKey } from "../amount-input";

const ROWS: KeypadKey[][] = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", "backspace"],
];

interface AmountKeypadProps {
  onKey: (key: KeypadKey) => void;
  /** Long-press on backspace clears the whole amount. */
  onClear: () => void;
}

export default function AmountKeypad({ onKey, onClear }: AmountKeypadProps) {
  return (
    <View style={styles.grid}>
      {ROWS.map((row) => (
        <View key={row.join("")} style={styles.row}>
          {row.map((key) => {
            const isBackspace = key === "backspace";
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={
                  isBackspace ? "Delete" : key === "." ? "Decimal point" : key
                }
                accessibilityHint={isBackspace ? "Long press to clear" : undefined}
                onPress={() => onKey(key)}
                onLongPress={isBackspace ? onClear : undefined}
                style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
              >
                {isBackspace ? (
                  <Ionicons name="backspace-outline" size={24} color={Colors.text} />
                ) : (
                  <Text style={styles.keyText}>{key}</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  key: {
    flex: 1,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  keyPressed: {
    backgroundColor: Colors.surfaceElevated,
  },
  keyText: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "600",
  },
});
