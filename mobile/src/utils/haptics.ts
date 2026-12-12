import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/*
 * Small wrappers around expo-haptics. Haptics are a nice-to-have, so a device
 * without support (web, some Android phones) must never surface an error.
 */

function safely(run: () => Promise<void>) {
  if (Platform.OS === "web") return;
  run().catch(() => {});
}

/** Light tap for primary buttons and the add button. */
export function tapFeedback() {
  safely(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

/** Tick for changing a selection, e.g. a filter chip or segment. */
export function selectionFeedback() {
  safely(() => Haptics.selectionAsync());
}

/** Confirms something was saved. */
export function successFeedback() {
  safely(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}
