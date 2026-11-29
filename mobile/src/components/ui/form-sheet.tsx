import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, FontSize, Radius, Spacing } from "@/theme";

import FormError from "./form-error";
import GradientButton from "./gradient-button";

interface FormSheetProps {
  visible: boolean;
  title: string;
  children: ReactNode;
  submitLabel: string;
  onSubmit: () => void;
  onClose: () => void;
  isSubmitting?: boolean;
  /** Shown above the submit button. */
  error?: string | null;
  /** Optional destructive action under the submit button, e.g. "Delete account". */
  destructiveLabel?: string;
  onDestructive?: () => void;
}

/**
 * Bottom sheet that holds a small form (create/edit dialogs). Stays above the
 * keyboard and scrolls when the content is taller than the screen.
 */
export default function FormSheet({
  visible,
  title,
  children,
  submitLabel,
  onSubmit,
  onClose,
  isSubmitting = false,
  error = null,
  destructiveLabel,
  onDestructive,
}: FormSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.lg) }]}>
          <View style={styles.handle} />
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>

          <View style={styles.footer}>
            <FormError message={error} />
            <GradientButton label={submitLabel} onPress={onSubmit} loading={isSubmitting} />
            {destructiveLabel && onDestructive && (
              <Pressable
                accessibilityRole="button"
                onPress={onDestructive}
                disabled={isSubmitting}
                style={({ pressed }) => [styles.destructive, pressed && styles.pressed]}
              >
                <Text style={styles.destructiveText}>{destructiveLabel}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  sheet: {
    maxHeight: "85%",
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
    marginBottom: Spacing.md,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: "700",
    marginBottom: Spacing.md,
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    gap: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  footer: {
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  destructive: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  pressed: {
    opacity: 0.6,
  },
  destructiveText: {
    color: Colors.danger,
    fontSize: FontSize.base,
    fontWeight: "600",
  },
});
