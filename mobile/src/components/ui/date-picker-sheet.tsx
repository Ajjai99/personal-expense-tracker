import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useEffect, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, FontSize, Radius, Spacing } from "@/theme";

interface DatePickerSheetProps {
  visible: boolean;
  value: Date;
  /** Latest selectable day (e.g. today, so transactions can't be in the future). */
  maximumDate?: Date;
  onChange: (date: Date) => void;
  onClose: () => void;
}

/**
 * Calendar date picker.
 * - iOS: a bottom sheet with an inline calendar and a Done button.
 * - Android: the system date dialog (opened imperatively, as the library recommends).
 */
export default function DatePickerSheet(props: DatePickerSheetProps) {
  return Platform.OS === "android" ? <AndroidDatePicker {...props} /> : <IosDatePicker {...props} />;
}

function AndroidDatePicker({ visible, value, maximumDate, onChange, onClose }: DatePickerSheetProps) {
  useEffect(() => {
    if (!visible) return;
    DateTimePickerAndroid.open({
      value,
      mode: "date",
      maximumDate,
      onChange: (event, date) => {
        if (event.type === "set" && date) onChange(date);
        onClose();
      },
    });
    // Only (re)open when it becomes visible.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  return null;
}

function IosDatePicker({ visible, value, maximumDate, onChange, onClose }: DatePickerSheetProps) {
  const insets = useSafeAreaInsets();
  // The calendar edits a draft; Done commits it, tapping outside cancels.
  const [draft, setDraft] = useState(value);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onShow={() => setDraft(value)}
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.lg) }]}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Choose a date
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Done"
            hitSlop={10}
            onPress={() => {
              onChange(draft);
              onClose();
            }}
          >
            <Text style={styles.done}>Done</Text>
          </Pressable>
        </View>
        <DateTimePicker
          testID="date-picker"
          value={draft}
          mode="date"
          display="inline"
          maximumDate={maximumDate}
          themeVariant="dark"
          accentColor={Colors.primaryLight}
          onChange={(_event, date) => {
            if (date) setDraft(date);
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
  },
  done: {
    color: Colors.primaryLight,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
});
