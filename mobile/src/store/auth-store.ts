import { create } from "zustand";

import type { AuthCredentials } from "@/features/auth/types";
import { configureApiSession } from "@/services/api-client";
import { toApiError } from "@/services/api-error";
import * as authApi from "@/services/auth-api";
import type { User } from "@/services/auth-api";
import {
  clearRefreshToken,
  getRefreshToken,
  saveRefreshToken,
} from "@/storage/token-storage";

import { useFinanceStore } from "./finance-store";

/**
 * - "restoring": checking for a saved session on launch (splash screen stays up)
 * - "signedOut": show Login / Register
 * - "signedIn":  show the app
 */
export type AuthStatus = "restoring" | "signedOut" | "signedIn";

interface AuthState {
  status: AuthStatus;
  user: User | null;
  /** Short-lived JWT, kept in memory only. */
  accessToken: string | null;

  /** On launch: exchange the saved refresh token for a session, if there is one. */
  restoreSession: () => Promise<void>;
  /** Throws `ApiError` (e.g. "Incorrect email or password.") for the form to show. */
  login: (credentials: AuthCredentials) => Promise<void>;
  register: (credentials: AuthCredentials) => Promise<void>;
  logout: () => Promise<void>;
  /** Saves name/email changes. Throws `ApiError` (e.g. wrong current password). */
  updateProfile: (changes: authApi.ProfileChanges) => Promise<void>;
  /** Sets a new password; other devices are signed out, this one gets new tokens. */
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  /**
   * Permanently deletes the account on the server, then clears everything on
   * this device. Throws `ApiError` (e.g. wrong password) and stays signed in.
   */
  deleteAccount: (currentPassword: string) => Promise<void>;
  /** Used by the API client when the access token expires. Returns null on failure. */
  refreshAccessToken: () => Promise<string | null>;
  /** Clears everything locally; used when the server ends the session. */
  endSession: () => Promise<void>;
}

/**
 * Refresh tokens rotate, so two refreshes with the same token would look like
 * token theft to the server and end the session. All callers share one request.
 */
let refreshInFlight: Promise<string | null> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  status: "restoring",
  user: null,
  accessToken: null,

  restoreSession: async () => {
    // Only meaningful at launch; never override a login that already happened.
    if (get().status !== "restoring") return;
    if (!(await getRefreshToken())) {
      set({ status: "signedOut" });
      return;
    }
    const accessToken = await get().refreshAccessToken();
    if (!accessToken) {
      set({ status: "signedOut" });
      return;
    }
    try {
      set({ user: await authApi.getMe(), status: "signedIn" });
    } catch {
      set({ status: "signedOut", accessToken: null });
    }
  },

  login: async (credentials) => {
    await startSession(await authApi.login(credentials));
  },

  register: async (credentials) => {
    await startSession(await authApi.register(credentials));
  },

  logout: async () => {
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      // Best effort: even if the server can't be reached, log out locally.
      await authApi.logout(refreshToken).catch(() => undefined);
    }
    await get().endSession();
  },

  updateProfile: async (changes) => {
    set({ user: await authApi.updateProfile(changes) });
  },

  changePassword: async (currentPassword, newPassword) => {
    const tokens = await authApi.changePassword(currentPassword, newPassword);
    // The old refresh token was revoked by the server; keep the new session.
    await saveRefreshToken(tokens.refreshToken);
    set({ accessToken: tokens.accessToken });
  },

  deleteAccount: async (currentPassword) => {
    await authApi.deleteAccount(currentPassword);
    // The server has already revoked every session; just forget it locally.
    await get().endSession();
  },

  refreshAccessToken: () => {
    refreshInFlight ??= renewAccessToken().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  },

  endSession: async () => {
    await clearRefreshToken();
    useFinanceStore.getState().reset();
    set({ status: "signedOut", user: null, accessToken: null });
  },
}));

/** Saves a fresh login/registration and switches the app to signed-in. */
async function startSession(response: authApi.AuthResponse): Promise<void> {
  await saveRefreshToken(response.refreshToken);
  useFinanceStore.getState().reset(); // never show a previous user's data
  useAuthStore.setState({
    status: "signedIn",
    user: response.user,
    accessToken: response.accessToken,
  });
}

/** Swaps the stored refresh token for a new pair. */
async function renewAccessToken(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    const tokens = await authApi.refresh(refreshToken);
    await saveRefreshToken(tokens.refreshToken);
    useAuthStore.setState({ accessToken: tokens.accessToken });
    return tokens.accessToken;
  } catch (error) {
    // 401 means the session is truly over (expired, revoked or reused): forget it.
    // Network errors keep the token so the next launch can try again.
    if (toApiError(error).status === 401) await clearRefreshToken();
    return null;
  }
}

// Let the API client read the token, renew it, and end the session on failure.
configureApiSession({
  getAccessToken: () => useAuthStore.getState().accessToken,
  refreshAccessToken: () => useAuthStore.getState().refreshAccessToken(),
  onSessionExpired: () => {
    void useAuthStore.getState().endSession();
  },
});

