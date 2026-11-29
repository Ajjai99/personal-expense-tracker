import { create, type AxiosError, type InternalAxiosRequestConfig } from "axios";

import { toApiError } from "./api-error";
import { API_BASE_URL, API_TIMEOUT_MS } from "./config";

declare module "axios" {
  interface AxiosRequestConfig {
    /**
     * Set on the single retry after a token refresh. Stored on the config (not
     * in a WeakSet) because Axios copies the config when a request is re-sent.
     */
    isRetryAfterRefresh?: boolean;
  }
}

/**
 * The single Axios instance used for every backend call.
 *
 * - Adds `Authorization: Bearer <access token>` to each request.
 * - On a 401, refreshes the access token once and retries the request once.
 * - If refreshing fails, the session is over: `onSessionExpired` signs the user out.
 * - Every error is rejected as an `ApiError` with a user-friendly message.
 */
export const api = create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

/** Hooks provided by the auth store (kept as callbacks to avoid circular imports). */
export interface SessionHandlers {
  getAccessToken: () => string | null;
  /** Returns a fresh access token, or null if the session can't be renewed. */
  refreshAccessToken: () => Promise<string | null>;
  onSessionExpired: () => void;
}

let session: SessionHandlers | null = null;

export function configureApiSession(handlers: SessionHandlers): void {
  session = handlers;
}

/** Auth endpoints never trigger a refresh: a 401 there is a real answer. */
function isAuthEndpoint(config: InternalAxiosRequestConfig): boolean {
  return config.url?.startsWith("/auth/") ?? false;
}

api.interceptors.request.use((config) => {
  const token = session?.getAccessToken();
  // A retry already carries the freshly issued token; don't overwrite it.
  if (token && !isAuthEndpoint(config) && !config.isRetryAfterRefresh) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config;
    const shouldRefresh =
      error.response?.status === 401 &&
      config !== undefined &&
      session !== null &&
      !isAuthEndpoint(config) &&
      !config.isRetryAfterRefresh;

    if (!shouldRefresh) throw toApiError(error);

    const newToken = await session!.refreshAccessToken();
    if (!newToken) {
      session!.onSessionExpired();
      throw toApiError(error);
    }

    config.isRetryAfterRefresh = true;
    config.headers.Authorization = `Bearer ${newToken}`;
    return api.request(config);
  },
);
