import { AxiosError } from "axios";

import {
  ApiError,
  NETWORK_ERROR_MESSAGE,
  TIMEOUT_MESSAGE,
  toApiError,
  UNKNOWN_ERROR_MESSAGE,
} from "@/services/api-error";

function axiosErrorWith(status: number, data: unknown) {
  return new AxiosError("failed", "ERR_BAD_RESPONSE", undefined, null, {
    status,
    data,
    statusText: "",
    headers: {},
    config: {} as never,
  });
}

describe("toApiError", () => {
  it("uses the backend's detail message and status", () => {
    expect(toApiError(axiosErrorWith(409, { detail: "Email taken." }))).toEqual(
      new ApiError("Email taken.", 409),
    );
  });

  it("falls back to a generic message when the body has no usable detail", () => {
    const error = toApiError(axiosErrorWith(500, "<html>Internal Server Error</html>"));
    expect(error.message).toBe(UNKNOWN_ERROR_MESSAGE);
    expect(error.status).toBe(500);
  });

  it("explains network failures and timeouts", () => {
    expect(toApiError(new AxiosError("Network Error", "ERR_NETWORK")).message).toBe(
      NETWORK_ERROR_MESSAGE,
    );
    expect(toApiError(new AxiosError("timeout", "ECONNABORTED")).message).toBe(TIMEOUT_MESSAGE);
  });

  it("passes ApiErrors through and wraps anything else", () => {
    const original = new ApiError("Already friendly", 400);
    expect(toApiError(original)).toBe(original);
    expect(toApiError(new TypeError("boom")).message).toBe(UNKNOWN_ERROR_MESSAGE);
  });
});
