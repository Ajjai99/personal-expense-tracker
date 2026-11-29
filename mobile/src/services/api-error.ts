import { isAxiosError } from "axios";

/**
 * Every failed API call is turned into an `ApiError` whose `message` can be
 * shown to the user as-is (forms display it inline).
 */
export class ApiError extends Error {
  /** HTTP status, or undefined when the server couldn't be reached. */
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const NETWORK_ERROR_MESSAGE =
  "Can't reach the server. Check your internet connection and try again.";
export const TIMEOUT_MESSAGE = "The server took too long to respond. Please try again.";
export const UNKNOWN_ERROR_MESSAGE = "Something went wrong. Please try again.";

/**
 * Converts anything thrown by Axios (or code around it) into an `ApiError`.
 * The backend always answers errors as `{"detail": "<message for the user>"}`.
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return new ApiError(TIMEOUT_MESSAGE);
    }
    if (!error.response) return new ApiError(NETWORK_ERROR_MESSAGE);

    const detail = (error.response.data as { detail?: unknown } | undefined)?.detail;
    const message = typeof detail === "string" && detail ? detail : UNKNOWN_ERROR_MESSAGE;
    return new ApiError(message, error.response.status);
  }

  return new ApiError(UNKNOWN_ERROR_MESSAGE);
}
