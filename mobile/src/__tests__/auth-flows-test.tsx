import { Alert } from "react-native";
import { act, fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { ApiError } from "@/services/api-error";
import * as authApi from "@/services/auth-api";
import * as financeApi from "@/services/finance-api";
import * as tokenStorage from "@/storage/token-storage";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import {
  signInWithData,
  signOut,
  testAccounts,
  testCategories,
  testUser,
} from "@/test-utils/fixtures";

/**
 * Drives the real Login / Register / Profile routes against a mocked API,
 * including the route guards that switch between signed-out and signed-in.
 */

jest.mock("@/services/auth-api");
jest.mock("@/services/finance-api");
jest.mock("@/storage/token-storage");

const auth = jest.mocked(authApi);
const finance = jest.mocked(financeApi);
const storage = jest.mocked(tokenStorage);

const SESSION = {
  accessToken: "access-1",
  refreshToken: "refresh-1",
  tokenType: "bearer" as const,
  expiresIn: 900,
  user: testUser,
};

const pressButton = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
const typeInto = (placeholder: string, text: string) =>
  fireEvent.changeText(screen.getByPlaceholderText(placeholder), text);

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  signOut();
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  // Data the app loads right after signing in.
  finance.fetchCategories.mockResolvedValue(testCategories);
  finance.fetchAccounts.mockResolvedValue(testAccounts);
  finance.fetchBudgets.mockResolvedValue([]);
  finance.fetchAllTransactions.mockResolvedValue([]);
});

afterEach(() => alertSpy.mockRestore());

describe("Login", () => {
  it("shows an inline error and stays on the screen when the email is invalid", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/login" });

    await typeInto("Email", "not-an-email");
    await typeInto("Password", "whatever");
    await pressButton("Login");

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("Please enter a valid email address.")).toBeTruthy();
    expect(router.getPathname()).toBe("/login");
    expect(auth.login).not.toHaveBeenCalled();
  });

  it("clears the error as soon as the user edits a field", async () => {
    await renderRouter("src/app", { initialUrl: "/login" });

    await pressButton("Login");
    expect(screen.getByText("Please enter your email address.")).toBeTruthy();

    await typeInto("Email", "a");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("logs in, saves the refresh token securely and opens the dashboard", async () => {
    auth.login.mockResolvedValue(SESSION);
    const router = await renderRouter("src/app", { initialUrl: "/login" });

    await typeInto("Email", " Ajjai@Example.com ");
    await typeInto("Password", "short"); // length is not checked at login
    await pressButton("Login");

    expect(auth.login).toHaveBeenCalledWith({
      email: "ajjai@example.com",
      password: "short",
      name: undefined,
    });
    expect(storage.saveRefreshToken).toHaveBeenCalledWith("refresh-1");
    expect(router.getPathname()).toBe("/dashboard");
    expect(screen.getByText("Hi, Ajjai 👋")).toBeTruthy();
    expect(finance.fetchAllTransactions).toHaveBeenCalled();
  });

  it("shows the server's message when the password is wrong", async () => {
    auth.login.mockRejectedValue(new ApiError("Incorrect email or password.", 401));
    const router = await renderRouter("src/app", { initialUrl: "/login" });

    await typeInto("Email", "ajjai@example.com");
    await typeInto("Password", "wrong-password");
    await pressButton("Login");

    expect(screen.getByText("Incorrect email or password.")).toBeTruthy();
    expect(router.getPathname()).toBe("/login");
    expect(useAuthStore.getState().status).toBe("signedOut");
  });

  it("switches to Register from the footer link", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/login" });

    await fireEvent.press(screen.getByRole("link", { name: "Sign Up" }));

    expect(router.getPathname()).toBe("/register");
    expect(screen.getByPlaceholderText("Full name")).toBeTruthy();
  });

  it("toggles password visibility", async () => {
    await renderRouter("src/app", { initialUrl: "/login" });

    expect(screen.getByPlaceholderText("Password").props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByLabelText("Show password"));
    expect(screen.getByPlaceholderText("Password").props.secureTextEntry).toBe(false);
  });
});

describe("Register", () => {
  async function fillRegistration(password = "correct-horse", confirm = password) {
    await typeInto("Full name", "  Ajjai ");
    await typeInto("Email", "ajjai@example.com");
    await typeInto("Password", password);
    await typeInto("Confirm password", confirm);
    await pressButton("Create Account");
  }

  it("requires matching passwords", async () => {
    await renderRouter("src/app", { initialUrl: "/register" });
    await fillRegistration("correct-horse", "correct-hose");

    expect(screen.getByText("Your passwords do not match.")).toBeTruthy();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it("enforces the minimum password length", async () => {
    await renderRouter("src/app", { initialUrl: "/register" });
    await fillRegistration("short");

    expect(screen.getByText("Password must be at least 8 characters.")).toBeTruthy();
  });

  it("creates the account and opens the welcome setup", async () => {
    // A brand-new account hasn't done the setup yet.
    auth.register.mockResolvedValue({
      ...SESSION,
      user: { ...testUser, onboardingCompleted: false },
    });
    const router = await renderRouter("src/app", { initialUrl: "/register" });
    await fillRegistration();

    expect(auth.register).toHaveBeenCalledWith({
      name: "Ajjai",
      email: "ajjai@example.com",
      password: "correct-horse",
    });
    expect(router.getPathname()).toBe("/onboarding");
  });

  it("shows the server's message when the email is taken", async () => {
    auth.register.mockRejectedValue(
      new ApiError("An account with this email already exists.", 409),
    );
    await renderRouter("src/app", { initialUrl: "/register" });
    await fillRegistration();

    expect(screen.getByText("An account with this email already exists.")).toBeTruthy();
  });
});

describe("Route protection and logout", () => {
  it("sends signed-out users to Login when they open an app screen", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/dashboard" });
    expect(router.getPathname()).toBe("/login");
  });

  it("logs out from Profile, clears the session and returns to Login", async () => {
    signInWithData();
    storage.getRefreshToken.mockResolvedValue("refresh-1");
    auth.logout.mockResolvedValue();
    const router = await renderRouter("src/app", { initialUrl: "/profile" });

    expect(screen.getByText("ajjai@example.com")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Log out" }));

    // Confirm in the alert by pressing its destructive "Log out" button.
    const buttons = alertSpy.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    await act(async () => buttons.find((button) => button.text === "Log out")?.onPress?.());
    await screen.findByPlaceholderText("Email");

    expect(auth.logout).toHaveBeenCalledWith("refresh-1");
    expect(storage.clearRefreshToken).toHaveBeenCalled();
    expect(useFinanceStore.getState().categories).toEqual([]);
    expect(router.getPathname()).toBe("/login");
  });
});
