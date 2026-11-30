import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Animated, BackHandler, Pressable, StyleSheet, Text, View } from "react-native";

import { type DialogButton, useDialogStore } from "@/store/dialog-store";
import { Colors, FontSize, Gradients, Radius, Spacing } from "@/theme";

/**
 * The app's themed dialog (see `showDialog` in store/dialog-store.ts).
 * Mounted once in the root layout, above every screen.
 *
 * Drawn as an overlay rather than a separate native modal, so it can appear
 * while a bottom sheet is still closing (iOS can't show two modals at once).
 * Tapping outside or Android's back button acts like the "cancel" button.
 */
export default function AppDialog() {
  const dialog = useDialogStore((state) => state.dialog);
  const close = useDialogStore((state) => state.close);
  // Created once; kept in state (not a ref) so it's safe to read while rendering.
  const [opacity] = useState(() => new Animated.Value(0));

  const cancelButton = dialog?.buttons.find((button) => button.style === "cancel");

  /** Closes first, then runs the action (which may open another dialog). */
  function press(button?: DialogButton) {
    close();
    button?.onPress?.();
  }

  // Fade in each new dialog.
  useEffect(() => {
    if (!dialog) return;
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }).start();
  }, [dialog, opacity]);

  // Android back button = cancel.
  useEffect(() => {
    if (!dialog) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      press(cancelButton);
      return true;
    });
    return () => subscription.remove();
    // `press` only depends on the current dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog]);

  if (!dialog) return null;

  // Two buttons sit side by side (Cancel first); one or three+ are stacked.
  const sideBySide = dialog.buttons.length === 2;
  const buttons = sideBySide
    ? [...dialog.buttons].sort((a, b) => Number(b.style === "cancel") - Number(a.style === "cancel"))
    : dialog.buttons;

  return (
    <Animated.View style={[styles.overlay, { opacity }]}>
      <Pressable
        style={FILL}
        onPress={() => press(cancelButton)}
        accessibilityLabel="Close"
        accessible={Boolean(cancelButton)}
      />
      <View
        testID="app-dialog"
        style={styles.card}
        accessibilityRole="alert"
        accessibilityViewIsModal
        accessibilityLabel={dialog.message ? `${dialog.title}. ${dialog.message}` : dialog.title}
      >
        <Text style={styles.title}>{dialog.title}</Text>
        {dialog.message && <Text style={styles.message}>{dialog.message}</Text>}

        <View style={[styles.buttons, sideBySide && styles.buttonsRow]}>
          {buttons.map((button) => (
            <DialogActionButton
              key={button.text}
              button={button}
              grow={sideBySide}
              onPress={() => press(button)}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

function DialogActionButton({
  button,
  grow,
  onPress,
}: {
  button: DialogButton;
  grow: boolean;
  onPress: () => void;
}) {
  const style = button.style ?? "default";
  const content = <Text style={[styles.buttonText, style === "cancel" && styles.cancelText]}>{button.text}</Text>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={button.text}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        grow && styles.grow,
        style === "cancel" && styles.cancelButton,
        style === "destructive" && styles.destructiveButton,
        pressed && styles.pressed,
      ]}
    >
      {style === "default" ? (
        <LinearGradient
          colors={Gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          {content}
        </LinearGradient>
      ) : (
        content
      )}
    </Pressable>
  );
}

/** Covers the whole parent (StyleSheet.absoluteFillObject no longer exists in RN 0.88). */
const FILL = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

const styles = StyleSheet.create({
  overlay: {
    ...FILL,
    backgroundColor: "rgba(4, 5, 12, 0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    padding: Spacing.xl,
    gap: Spacing.sm,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surface,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.lg + 2,
    fontWeight: "700",
  },
  message: {
    color: Colors.textSoft,
    fontSize: FontSize.base,
    lineHeight: 21,
  },
  buttons: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  buttonsRow: {
    flexDirection: "row",
  },
  button: {
    height: 46,
    borderRadius: Radius.md,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  grow: {
    flex: 1,
  },
  gradient: {
    ...FILL,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surfaceElevated,
  },
  destructiveButton: {
    backgroundColor: Colors.danger,
  },
  pressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  cancelText: {
    color: Colors.textSoft,
    fontWeight: "600",
  },
});
