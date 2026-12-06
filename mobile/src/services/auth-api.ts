import type { AuthCredentials } from "@/features/auth/types";

import { api } from "./api-client";

/** Calls to the backend's /auth endpoints and /me. Shapes mirror backend/app/schemas/auth.py. */

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  /** Most the user wants to spend in a calendar month, in paise; null if not set. */
  monthlyLimit: number | null;
  /** False until the welcome setup is finished or skipped. */
  onboardingCompleted: boolean;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: "bearer";
  /** Access token lifetime in seconds. */
  expiresIn: number;
}

export interface AuthResponse extends TokenPair {
  user: User;
}

export async function register(credentials: AuthCredentials): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/register", credentials);
  return data;
}

export async function login(credentials: AuthCredentials): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/login", {
    email: credentials.email,
    password: credentials.password,
  });
  return data;
}

export async function refresh(refreshToken: string): Promise<TokenPair> {
  const { data } = await api.post<TokenPair>("/auth/refresh", { refreshToken });
  return data;
}

export async function logout(refreshToken: string): Promise<void> {
  await api.post("/auth/logout", { refreshToken });
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>("/me");
  return data;
}

export interface ProfileChanges {
  name?: string;
  email?: string;
  /** Required by the server when `email` changes. */
  currentPassword?: string;
  /** Monthly spending limit in paise; `null` clears it. */
  monthlyLimit?: number | null;
  /** Marks the welcome setup as done (finished or skipped). */
  onboardingCompleted?: true;
}

export async function updateProfile(changes: ProfileChanges): Promise<User> {
  const { data } = await api.patch<User>("/me", changes);
  return data;
}

/** Returns a fresh token pair; every other session (device) is signed out. */
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<TokenPair> {
  const { data } = await api.post<TokenPair>("/me/password", { currentPassword, newPassword });
  return data;
}

/** Permanently deletes the account and all of its data. Needs the current password. */
export async function deleteAccount(currentPassword: string): Promise<void> {
  await api.delete("/me", { data: { currentPassword } });
}
