/**
 * Where the FastAPI backend lives.
 *
 * Set `EXPO_PUBLIC_API_URL` in `mobile/.env.local` (see `.env.example`).
 * On a physical phone use your computer's Wi-Fi IP, e.g. http://192.168.0.128:8000;
 * `localhost` only works in a simulator on the same machine.
 *
 * Must be read as the literal `process.env.EXPO_PUBLIC_API_URL`: Expo inlines
 * it at bundle time and does not support dynamic access.
 */
const serverUrl = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

/** Base URL for all API calls, e.g. "http://192.168.0.128:8000/api/v1". */
export const API_BASE_URL = `${serverUrl.replace(/\/+$/, "")}/api/v1`;

/** Requests slower than this fail with a "server took too long" error. */
export const API_TIMEOUT_MS = 15_000;
