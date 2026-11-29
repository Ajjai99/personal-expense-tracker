import {
  isValidEmail,
  normalizeEmail,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/features/auth/validation";

/*
 * Client-side checks for the Edit Profile and Change Password forms.
 * The backend applies the same rules (backend/app/schemas/auth.py).
 */

export const PROFILE_NAME_MAX_LENGTH = 100;

export interface ProfileFormValues {
  name: string;
  email: string;
  currentPassword: string;
}

/** True when the (normalised) email differs from the one on the account. */
export function isEmailChanged(email: string, currentEmail: string): boolean {
  return normalizeEmail(email) !== normalizeEmail(currentEmail);
}

/** First problem with the profile form, or null when it can be saved. */
export function validateProfileForm(
  values: ProfileFormValues,
  currentEmail: string,
): string | null {
  if (!values.name.trim()) return "Please enter your name.";
  if (!values.email.trim()) return "Please enter your email address.";
  if (!isValidEmail(values.email)) return "Please enter a valid email address.";
  if (isEmailChanged(values.email, currentEmail) && !values.currentPassword) {
    return "Enter your current password to change your email.";
  }
  return null;
}

export interface PasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/** First problem with the change-password form, or null when it can be submitted. */
export function validatePasswordChange(values: PasswordFormValues): string | null {
  if (!values.currentPassword) return "Please enter your current password.";
  if (values.newPassword.length < PASSWORD_MIN_LENGTH) {
    return `Your new password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (values.newPassword.length > PASSWORD_MAX_LENGTH) {
    return `Your new password must be at most ${PASSWORD_MAX_LENGTH} characters.`;
  }
  if (values.newPassword === values.currentPassword) {
    return "Your new password must be different from the current one.";
  }
  if (values.newPassword !== values.confirmPassword) return "The new passwords do not match.";
  return null;
}
