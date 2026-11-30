import { Alert } from "react-native";
import { fireEvent, renderRouter, screen, testRouter } from "expo-router/testing-library";

import { ApiError } from "@/services/api-error";
import * as authApi from "@/services/auth-api";
import * as tokenStorage from "@/storage/token-storage";
import { useAuthStore } from "@/store/auth-store";
import { signInWithData, testUser } from "@/test-utils/fixtures";

/** Edit Profile and Change Password, driven through the real routes with a mocked API. */

jest.mock("@/services/auth-api");
jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const auth = jest.mocked(authApi);
const storage = jest.mocked(tokenStorage);

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  signInWithData();
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => alertSpy.mockRestore());

const pressButton = (name: string | RegExp) => fireEvent.press(screen.getByRole("button", { name }));
const typeInto = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

describe("Edit profile", () => {
  it("renames without asking for a password and finishes on the Dashboard", async () => {
    auth.updateProfile.mockResolvedValue({ ...testUser, name: "Ajjai PR" });
    const router = await renderRouter("src/app", { initialUrl: "/profile" });

    await pressButton(/^Edit profile/);
    expect(router.getPathname()).toBe("/edit-profile");
    expect(screen.queryByLabelText("Current password")).toBeNull();

    await typeInto("Name", "Ajjai PR");
    await pressButton("Save changes");

    expect(auth.updateProfile).toHaveBeenCalledWith({ name: "Ajjai PR" });
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("Profile updated")).toBeTruthy();
    expect(screen.getByText("Hi, Ajjai PR 👋")).toBeTruthy();
    // The edit screen was closed, not left underneath.
    expect(testRouter.canGoBack()).toBe(false);
  });

  it("asks for the current password only when the email changes", async () => {
    auth.updateProfile.mockResolvedValue({ ...testUser, email: "new@example.com" });
    await renderRouter("src/app", { initialUrl: "/edit-profile" });

    await typeInto("Email", " New@Example.com ");
    expect(screen.getByLabelText("Current password")).toBeTruthy();

    await pressButton("Save changes");
    expect(screen.getByText("Enter your current password to change your email.")).toBeTruthy();
    expect(auth.updateProfile).not.toHaveBeenCalled();

    await typeInto("Current password", "correct-horse");
    await pressButton("Save changes");
    expect(auth.updateProfile).toHaveBeenCalledWith({
      name: "Ajjai",
      email: "new@example.com",
      currentPassword: "correct-horse",
    });
  });

  it("shows the server's message when the email is taken", async () => {
    auth.updateProfile.mockRejectedValue(
      new ApiError("An account with this email already exists.", 409),
    );
    const router = await renderRouter("src/app", { initialUrl: "/edit-profile" });

    await typeInto("Email", "bob@example.com");
    await typeInto("Current password", "correct-horse");
    await pressButton("Save changes");

    expect(screen.getByText("An account with this email already exists.")).toBeTruthy();
    expect(router.getPathname()).toBe("/edit-profile");
  });
});

describe("Change password", () => {
  async function fillForm(current: string, next: string, confirm = next) {
    await typeInto("Current password", current);
    await typeInto("New password", next);
    await typeInto("Confirm new password", confirm);
    await pressButton("Change password");
  }

  it("changes the password, keeps this device signed in and finishes on the Dashboard", async () => {
    auth.changePassword.mockResolvedValue({
      accessToken: "access-2",
      refreshToken: "refresh-2",
      tokenType: "bearer",
      expiresIn: 900,
    });
    const router = await renderRouter("src/app", { initialUrl: "/profile" });

    await pressButton(/^Change password/);
    await fillForm("old-password", "new-password-123");

    expect(auth.changePassword).toHaveBeenCalledWith("old-password", "new-password-123");
    expect(storage.saveRefreshToken).toHaveBeenCalledWith("refresh-2");
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("Password changed. Other devices were signed out.")).toBeTruthy();
    expect(testRouter.canGoBack()).toBe(false);
    expect(useAuthStore.getState().status).toBe("signedIn");
  });

  it("checks the form before calling the server", async () => {
    await renderRouter("src/app", { initialUrl: "/change-password" });
    await fillForm("old-password", "new-password-123", "new-password-124");

    expect(screen.getByText("The new passwords do not match.")).toBeTruthy();
    expect(auth.changePassword).not.toHaveBeenCalled();
  });

  it("shows a wrong current password inline and stays signed in", async () => {
    auth.changePassword.mockRejectedValue(
      new ApiError("Your current password is incorrect.", 422),
    );
    const router = await renderRouter("src/app", { initialUrl: "/change-password" });
    await fillForm("wrong-password", "new-password-123");

    expect(screen.getByText("Your current password is incorrect.")).toBeTruthy();
    expect(router.getPathname()).toBe("/change-password");
    expect(useAuthStore.getState().status).toBe("signedIn");
  });
});
