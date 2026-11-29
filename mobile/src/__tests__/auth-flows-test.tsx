import { Alert } from "react-native";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

/**
 * Drives the real Login / Register routes. Until the backend is connected,
 * a valid login goes straight to the dashboard and registration shows an alert.
 */

const pressButton = (name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));
const typeInto = (placeholder: string, text: string) =>
  fireEvent.changeText(screen.getByPlaceholderText(placeholder), text);

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => {
  alertSpy.mockRestore();
});

describe("Login", () => {
  it("shows an inline error and stays on the screen when the email is invalid", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/login" });

    await typeInto("Email", "not-an-email");
    await typeInto("Password", "whatever");
    await pressButton("Login");

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("Please enter a valid email address.")).toBeTruthy();
    expect(router.getPathname()).toBe("/login");
  });

  it("clears the error as soon as the user edits a field", async () => {
    await renderRouter("src/app", { initialUrl: "/login" });

    await pressButton("Login");
    expect(screen.getByText("Please enter your email address.")).toBeTruthy();

    await typeInto("Email", "a");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("goes to the dashboard with valid credentials", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/login" });

    await typeInto("Email", " Ajjai@Example.com ");
    await typeInto("Password", "short"); // length is not checked at login
    await pressButton("Login");

    expect(router.getPathname()).toBe("/dashboard");
  });

  it("switches to Register from the footer link", async () => {
    const router = await renderRouter("src/app", { initialUrl: "/login" });

    await fireEvent.press(screen.getByRole("link", { name: "Sign Up" }));

    expect(router.getPathname()).toBe("/register");
    expect(screen.getByPlaceholderText("Full name")).toBeTruthy();
  });

  it("toggles password visibility", async () => {
    await renderRouter("src/app", { initialUrl: "/login" });
    const password = screen.getByPlaceholderText("Password");

    expect(password.props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByLabelText("Show password"));
    expect(screen.getByPlaceholderText("Password").props.secureTextEntry).toBe(false);
  });
});

describe("Register", () => {
  it("requires matching passwords", async () => {
    await renderRouter("src/app", { initialUrl: "/register" });

    await typeInto("Full name", "Ajjai");
    await typeInto("Email", "ajjai@example.com");
    await typeInto("Password", "correct-horse");
    await typeInto("Confirm password", "correct-hose");
    await pressButton("Create Account");

    expect(screen.getByText("Your passwords do not match.")).toBeTruthy();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it("enforces the minimum password length", async () => {
    await renderRouter("src/app", { initialUrl: "/register" });

    await typeInto("Full name", "Ajjai");
    await typeInto("Email", "ajjai@example.com");
    await typeInto("Password", "short");
    await typeInto("Confirm password", "short");
    await pressButton("Create Account");

    expect(screen.getByText("Password must be at least 8 characters.")).toBeTruthy();
  });

  it("submits a valid form (backend placeholder alert for now)", async () => {
    await renderRouter("src/app", { initialUrl: "/register" });

    await typeInto("Full name", "Ajjai");
    await typeInto("Email", "ajjai@example.com");
    await typeInto("Password", "correct-horse");
    await typeInto("Confirm password", "correct-horse");
    await pressButton("Create Account");

    expect(screen.queryByRole("alert")).toBeNull();
    expect(alertSpy).toHaveBeenCalledWith("Registration UI ready", expect.any(String));
  });
});
