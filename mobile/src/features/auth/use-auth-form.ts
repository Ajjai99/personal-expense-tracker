import { useState } from "react";

import type { AuthCredentials, AuthField, AuthFormValues, AuthMode } from "./types";
import { toCredentials, validateAuthForm } from "./validation";

const EMPTY_VALUES: AuthFormValues = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

/** Fallback text when a submit handler throws something without a message. */
const GENERIC_ERROR = "Something went wrong. Please try again.";

/**
 * Holds the auth form's state and runs the submit flow:
 * validate → call `onSubmit` with cleaned credentials → surface any error.
 *
 * `onSubmit` may be async (e.g. an API call). If it throws, the error's
 * message is shown in the form, so services should throw user-readable errors.
 */
export function useAuthForm(
  mode: AuthMode,
  onSubmit: (credentials: AuthCredentials) => void | Promise<void>,
) {
  const [values, setValues] = useState<AuthFormValues>(EMPTY_VALUES);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Updates one field and clears the error, since the user is fixing it. */
  const setField = (field: AuthField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setError(null);
  };

  const submit = async () => {
    // Ignore double taps while a request is in flight.
    if (isSubmitting) return;

    const validationError = validateAuthForm(mode, values);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(toCredentials(mode, values));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : GENERIC_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  };

  return { values, setField, error, isSubmitting, submit };
}
