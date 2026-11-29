import {
  isEmailChanged,
  validatePasswordChange,
  validateProfileForm,
} from "@/features/profile/profile-validation";

const CURRENT = "ajjai@example.com";

describe("validateProfileForm", () => {
  const valid = { name: "Ajjai", email: CURRENT, currentPassword: "" };

  it("accepts a rename without a password", () => {
    expect(validateProfileForm({ ...valid, name: "Ajjai PR" }, CURRENT)).toBeNull();
  });

  it("treats case and spaces as the same email", () => {
    expect(isEmailChanged("  AJJAI@example.com ", CURRENT)).toBe(false);
    expect(validateProfileForm({ ...valid, email: " Ajjai@Example.com" }, CURRENT)).toBeNull();
  });

  it.each([
    [{ name: "  " }, "Please enter your name."],
    [{ email: "" }, "Please enter your email address."],
    [{ email: "nope" }, "Please enter a valid email address."],
    [{ email: "new@example.com" }, "Enter your current password to change your email."],
  ])("rejects %p", (overrides, message) => {
    expect(validateProfileForm({ ...valid, ...overrides }, CURRENT)).toBe(message);
  });

  it("accepts a new email with the current password", () => {
    expect(
      validateProfileForm({ ...valid, email: "new@example.com", currentPassword: "pw" }, CURRENT),
    ).toBeNull();
  });
});

describe("validatePasswordChange", () => {
  const valid = {
    currentPassword: "old-password",
    newPassword: "new-password-123",
    confirmPassword: "new-password-123",
  };

  it("accepts a valid change", () => {
    expect(validatePasswordChange(valid)).toBeNull();
  });

  it.each([
    [{ currentPassword: "" }, "Please enter your current password."],
    [
      { newPassword: "short", confirmPassword: "short" },
      "Your new password must be at least 8 characters.",
    ],
    [
      { newPassword: "old-password", confirmPassword: "old-password" },
      "Your new password must be different from the current one.",
    ],
    [{ confirmPassword: "something-else" }, "The new passwords do not match."],
  ])("rejects %p", (overrides, message) => {
    expect(validatePasswordChange({ ...valid, ...overrides })).toBe(message);
  });
});
