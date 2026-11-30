import { create } from "zustand";

/**
 * App-themed replacement for React Native's `Alert.alert`.
 *
 * `showDialog(title, message, buttons)` takes the same arguments as
 * `Alert.alert`, so switching a call site is a one-word change, but the
 * dialog is drawn by `components/ui/app-dialog.tsx` in the app's own colours.
 */

export interface DialogButton {
  text: string;
  /** "cancel": outlined; "destructive": red; "default": purple. */
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
}

export interface DialogContent {
  /** Changes for every dialog shown, so a new one never reuses old state. */
  id: number;
  title: string;
  message?: string;
  buttons: DialogButton[];
}

interface DialogState {
  dialog: DialogContent | null;
  show: (title: string, message?: string, buttons?: DialogButton[]) => void;
  close: () => void;
}

/** With no buttons given, a dialog just has "OK" (like Alert.alert). */
const DEFAULT_BUTTONS: DialogButton[] = [{ text: "OK" }];

export const useDialogStore = create<DialogState>()((set, get) => ({
  dialog: null,
  show: (title, message, buttons) =>
    set({
      dialog: {
        id: (get().dialog?.id ?? 0) + 1,
        title,
        message,
        buttons: buttons && buttons.length > 0 ? buttons : DEFAULT_BUTTONS,
      },
    }),
  close: () => set({ dialog: null }),
}));

/** Shows a themed dialog. Same arguments as `Alert.alert`. */
export function showDialog(title: string, message?: string, buttons?: DialogButton[]): void {
  useDialogStore.getState().show(title, message, buttons);
}
