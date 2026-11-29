/** Which variant of the auth screen is shown. Each has its own route. */
export type AuthMode = "login" | "register";

/** Raw values typed into the auth form (before trimming / normalising). */
export interface AuthFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type AuthField = keyof AuthFormValues;

/** Cleaned-up values that are safe to send to the backend. */
export interface AuthCredentials {
  /** Only present when registering. */
  name?: string;
  email: string;
  password: string;
}
