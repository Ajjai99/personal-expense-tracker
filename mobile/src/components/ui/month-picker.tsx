import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { Colors, FontSize, Shadow } from "@/theme";
import { addMonths, formatMonthYear, startOfMonth } from "@/utils/date";
import { selectionFeedback } from "@/utils/haptics";

import OptionSheet from "./option-sheet";

/** How many months back the picker offers, including the current one. */
const MONTHS_OFFERED = 12;

interface MonthPickerProps {
  /** First day of the selected month. */
  value: Date;
  onChange: (month: Date) => void;
  /** Today; the newest month offered. */
  now: Date;
}

/** Charcoal pill such as "Dec 2026 ▾" that opens a list of recent months. */
export default function MonthPicker({ value, onChange, now }: MonthPickerProps) {
  const [open, setOpen] = useState(false);
  const months = Array.from({ length: MONTHS_OFFERED }, (_, index) =>
    addMonths(startOfMonth(now), -index),
  );
  const keyOf = (month: Date) => `${month.getFullYear()}-${month.getMonth()}`;
  const label = formatMonthYear(value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Choose month, ${label} selected`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      >
        <Text style={styles.label}>{label}</Text>
        <Ionicons name="chevron-down" size={16} color={Colors.lemon} />
      </Pressable>

      <OptionSheet
        visible={open}
        title="Choose month"
        options={months.map((month) => ({ value: keyOf(month), label: formatMonthYear(month) }))}
        selected={keyOf(value)}
        onSelect={(key) => {
          const month = months.find((candidate) => keyOf(candidate) === key);
          if (month) {
            selectionFeedback();
            onChange(month);
          }
        }}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.charcoal,
    ...Shadow.raised,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    color: Colors.lemon,
    fontSize: FontSize.base - 1,
    fontWeight: "700",
  },
});
