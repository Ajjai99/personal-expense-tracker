import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import AppDialog from "@/components/ui/app-dialog";
import { showDialog, useDialogStore } from "@/store/dialog-store";
import { Colors } from "@/theme";

const dialog = () => screen.getByTestId("app-dialog");
const buttonsInDialog = () =>
  within(dialog())
    .getAllByRole("button")
    .map((button) => button.props.accessibilityLabel);
const backgroundOf = (name: string) =>
  StyleSheet.flatten(within(dialog()).getByRole("button", { name }).props.style).backgroundColor;

beforeEach(() => {
  useDialogStore.setState({ dialog: null });
});

it("renders nothing until a dialog is shown", async () => {
  await render(<AppDialog />);
  expect(screen.queryByTestId("app-dialog")).toBeNull();
});

it("shows title, message and buttons, with Cancel first and Delete in red", async () => {
  await render(<AppDialog />);
  await act(async () =>
    showDialog("Delete this transaction?", "This can't be undone.", [
      { text: "Delete", style: "destructive" },
      { text: "Cancel", style: "cancel" },
    ]),
  );

  expect(within(dialog()).getByText("Delete this transaction?")).toBeTruthy();
  expect(within(dialog()).getByText("This can't be undone.")).toBeTruthy();
  expect(buttonsInDialog()).toEqual(["Cancel", "Delete"]);
  expect(backgroundOf("Delete")).toBe(Colors.danger);
  expect(backgroundOf("Cancel")).toBe(Colors.surfaceElevated);
});

it("closes, then runs the pressed button's action", async () => {
  const onDelete = jest.fn();
  await render(<AppDialog />);
  await act(async () =>
    showDialog("Delete?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onDelete },
    ]),
  );

  await fireEvent.press(within(dialog()).getByRole("button", { name: "Delete" }));

  expect(onDelete).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId("app-dialog")).toBeNull();
});

it("shows a single OK when no buttons are given", async () => {
  await render(<AppDialog />);
  await act(async () => showDialog("Notifications", "Coming soon."));

  expect(buttonsInDialog()).toEqual(["OK"]);
  await fireEvent.press(within(dialog()).getByRole("button", { name: "OK" }));
  expect(screen.queryByTestId("app-dialog")).toBeNull();
});

it("treats a tap outside as Cancel", async () => {
  const onCancel = jest.fn();
  await render(<AppDialog />);
  await act(async () =>
    showDialog("Log out?", undefined, [
      { text: "Cancel", style: "cancel", onPress: onCancel },
      { text: "Log out", style: "destructive" },
    ]),
  );

  // The fade-in doesn't run in tests (opacity stays 0), so ask for the backdrop explicitly.
  await fireEvent.press(screen.getByLabelText("Close", { includeHiddenElements: true }));

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId("app-dialog")).toBeNull();
});

it("can open a follow-up dialog from a button", async () => {
  await render(<AppDialog />);
  await act(async () =>
    showDialog("First", undefined, [
      { text: "Next", onPress: () => showDialog("Second", "Shown after the first closed.") },
    ]),
  );

  await fireEvent.press(within(dialog()).getByRole("button", { name: "Next" }));

  expect(within(dialog()).getByText("Second")).toBeTruthy();
});
