import { Alert } from "react-native";
import { act, fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { ApiError } from "@/services/api-error";
import * as authApi from "@/services/auth-api";
import { useAuthStore } from "@/store/auth-store";
import { signInWithData } from "@/test-utils/fixtures";

/** Profile → Delete account, through the real routes with a mocked API. */

jest.mock("@/services/auth-api");
jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const auth = jest.mocked(authApi);
let alertSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  signInWithData();
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => alertSpy.mockRestore());

const pressButton = (name: string | RegExp) => fireEvent.press(screen.getByRole("button", { name }));

async function confirmInAlert(text: string) {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as { text: string; onPress?: () => void }[];
  await act(async () => buttons.find((button) => button.text === text)?.onPress?.());
}

it("is reachable from Profile and explains what will be deleted", async () => {
  const router = await renderRouter("src/app", { initialUrl: "/profile" });

  await pressButton("Delete account");

  expect(router.getPathname()).toBe("/delete-account");
  expect(screen.getByText("This permanently deletes ajjai@example.com")).toBeTruthy();
  expect(screen.getByText("All transactions: expenses, income and transfers")).toBeTruthy();
});

it("needs the password before asking for the final confirmation", async () => {
  await renderRouter("src/app", { initialUrl: "/delete-account" });

  await pressButton("Delete my account");

  expect(screen.getByText("Enter your password to confirm it's you.")).toBeTruthy();
  expect(alertSpy).not.toHaveBeenCalled();
});

it("does nothing if the final confirmation is cancelled", async () => {
  await renderRouter("src/app", { initialUrl: "/delete-account" });

  await fireEvent.changeText(screen.getByLabelText("Current password"), "correct-horse");
  await pressButton("Delete my account");
  await confirmInAlert("Cancel");

  expect(auth.deleteAccount).not.toHaveBeenCalled();
  expect(useAuthStore.getState().status).toBe("signedIn");
});

it("deletes the account and returns to Login with a confirmation", async () => {
  auth.deleteAccount.mockResolvedValue();
  const router = await renderRouter("src/app", { initialUrl: "/delete-account" });

  await fireEvent.changeText(screen.getByLabelText("Current password"), "correct-horse");
  await pressButton("Delete my account");
  expect(alertSpy).toHaveBeenCalledWith(
    "Delete your account?",
    expect.stringContaining("can't be undone"),
    expect.any(Array),
  );
  await confirmInAlert("Delete forever");
  await screen.findByPlaceholderText("Email");

  expect(auth.deleteAccount).toHaveBeenCalledWith("correct-horse");
  expect(router.getPathname()).toBe("/login");
  expect(screen.getByText("Your account has been deleted")).toBeTruthy();
  expect(useAuthStore.getState().user).toBeNull();
});

it("shows a wrong password inline and keeps the user signed in", async () => {
  auth.deleteAccount.mockRejectedValue(new ApiError("Your current password is incorrect.", 422));
  const router = await renderRouter("src/app", { initialUrl: "/delete-account" });

  await fireEvent.changeText(screen.getByLabelText("Current password"), "wrong-password");
  await pressButton("Delete my account");
  await confirmInAlert("Delete forever");

  expect(screen.getByText("Your current password is incorrect.")).toBeTruthy();
  expect(router.getPathname()).toBe("/delete-account");
  expect(useAuthStore.getState().status).toBe("signedIn");
});
