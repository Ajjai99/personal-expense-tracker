import type { AuthCredentials, AuthFormValues, AuthMode } from "./types";

/*
 * Client-side validation for the login / register form.
 *
 * These rules give instant feedback only. The backend applies the same
 * rules again, so keep the limits below in sync with the API.
 */

export const NAME_MAX_LENGTH = 100;
/** RFC 5321 limit for a full email address. */
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
/** Upper bound keeps password hashing (Argon2id) cheap on the server. */
export const PASSWORD_MAX_LENGTH = 128;

/** Deliberately simple: "something@something.tld". The server has the final say. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Lower-cases and trims an email so "Ajjai@X.com " and "ajjai@x.com" are the same account. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return normalized.length <= EMAIL_MAX_LENGTH && EMAIL_PATTERN.test(normalized);
}

/** Rules shared by both modes: a valid email and a non-empty password. */
function validateCommonFields(values: AuthFormValues): string | null {
  if (!values.email.trim()) return "Please enter your email address.";
  if (!isValidEmail(values.email)) return "Please enter a valid email address.";
  if (!values.password) return "Please enter your password.";
  return null;
}

/** Extra rules that only apply when creating an account. */
function validateRegistrationFields(values: AuthFormValues): string | null {
  if (values.password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (values.password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`;
  }
  if (values.password !== values.confirmPassword) {
    return "Your passwords do not match.";
  }
  return null;
}

/**
 * Returns the first problem with the form as a user-facing message,
 * or `null` when the form can be submitted.
 *
 * Login deliberately does NOT check password length: existing accounts
 * may predate the current rules, and it avoids revealing the policy.
 */
export function validateAuthForm(mode: AuthMode, values: AuthFormValues): string | null {
  if (mode === "register" && !values.name.trim()) {
    return "Please enter your name.";
  }

  const commonError = validateCommonFields(values);
  if (commonError) return commonError;

  return mode === "register" ? validateRegistrationFields(values) : null;
}

/** Converts validated form values into the payload sent to the API. */
export function toCredentials(mode: AuthMode, values: AuthFormValues): AuthCredentials {
  return {
    name: mode === "register" ? values.name.trim() : undefined,
    email: normalizeEmail(values.email),
    // Passwords are sent exactly as typed; spaces can be intentional.
    password: values.password,
  };
}
