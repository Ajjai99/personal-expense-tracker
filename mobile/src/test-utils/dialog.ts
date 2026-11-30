/**
 * Helpers for the app's themed dialog (components/ui/app-dialog.tsx) in tests.
 * Queries are scoped to the dialog so e.g. its "Delete" button is never
 * confused with a "Delete" key elsewhere on the screen.
 */
import { fireEvent, screen, within } from "expo-router/testing-library";

export function getDialog() {
  return screen.getByTestId("app-dialog");
}

export function queryDialog() {
  return screen.queryByTestId("app-dialog");
}

/** Presses a button (by its text) in the open dialog. */
export async function pressDialogButton(text: string) {
  await fireEvent.press(within(getDialog()).getByRole("button", { name: text }));
}
