import type { AuthFormValues } from "@/features/auth/types";
import {
  isValidEmail,
  normalizeEmail,
  PASSWORD_MAX_LENGTH,
  toCredentials,
  validateAuthForm,
} from "@/features/auth/validation";

const valid: AuthFormValues = {
  name: "Ajjai",
  email: "ajjai@example.com",
  password: "correct-horse",
  confirmPassword: "correct-horse",
};

const withValues = (overrides: Partial<AuthFormValues>) => ({ ...valid, ...overrides });

describe("email helpers", () => {
  it("normalises case and surrounding spaces", () => {
    expect(normalizeEmail("  Ajjai@Example.COM ")).toBe("ajjai@example.com");
  });

  it.each([
    ["ajjai@example.com", true],
    [" Ajjai@Example.com ", true],
    ["ajjai@example", false],
    ["ajjai example.com", false],
    ["@example.com", false],
    [`${"a".repeat(250)}@x.io`, false], // longer than 254 characters
  ])("isValidEmail(%p) is %p", (email, expected) => {
    expect(isValidEmail(email)).toBe(expected);
  });
});

describe("validateAuthForm — login", () => {
  it("accepts a valid email and any non-empty password", () => {
    // Short passwords are allowed at login: the server decides if they are correct.
    expect(validateAuthForm("login", withValues({ password: "short" }))).toBeNull();
  });

  it("ignores the name and confirm-password fields", () => {
    expect(
      validateAuthForm("login", withValues({ name: "", confirmPassword: "different" })),
    ).toBeNull();
  });

  it.each([
    [{ email: "" }, "Please enter your email address."],
    [{ email: "   " }, "Please enter your email address."],
    [{ email: "not-an-email" }, "Please enter a valid email address."],
    [{ password: "" }, "Please enter your password."],
  ])("rejects %p", (overrides, message) => {
    expect(validateAuthForm("login", withValues(overrides))).toBe(message);
  });
});

describe("validateAuthForm — register", () => {
  it("accepts a complete, valid form", () => {
    expect(validateAuthForm("register", valid)).toBeNull();
  });

  it.each([
    [{ name: "  " }, "Please enter your name."],
    [{ password: "short", confirmPassword: "short" }, "Password must be at least 8 characters."],
    [
      {
        password: "x".repeat(PASSWORD_MAX_LENGTH + 1),
        confirmPassword: "x".repeat(PASSWORD_MAX_LENGTH + 1),
      },
      "Password must be at most 128 characters.",
    ],
    [{ confirmPassword: "something-else" }, "Your passwords do not match."],
  ])("rejects %p", (overrides, message) => {
    expect(validateAuthForm("register", withValues(overrides))).toBe(message);
  });

  it("reports the first problem only (name before email)", () => {
    expect(validateAuthForm("register", withValues({ name: "", email: "" }))).toBe(
      "Please enter your name.",
    );
  });
});

describe("toCredentials", () => {
  it("cleans the payload for registration", () => {
    expect(
      toCredentials(
        "register",
        withValues({ name: "  Ajjai PR ", email: " Ajjai@Example.com ", password: " pass word " }),
      ),
    ).toEqual({ name: "Ajjai PR", email: "ajjai@example.com", password: " pass word " });
  });

  it("omits the name when logging in", () => {
    expect(toCredentials("login", valid).name).toBeUndefined();
  });
});
