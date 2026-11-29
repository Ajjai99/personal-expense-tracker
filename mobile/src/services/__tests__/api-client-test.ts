import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";

import { api, configureApiSession } from "@/services/api-client";
import { ApiError, NETWORK_ERROR_MESSAGE } from "@/services/api-error";

/**
 * Exercises the interceptors with a fake Axios adapter (no network):
 * auth header, refresh-and-retry on 401, and session expiry.
 */

type Reply = { status: number; data?: unknown } | "network-error";

/** Fake adapter: answers each request from `replies` in order and records requests. */
function fakeServer(replies: Reply[]) {
  const requests: InternalAxiosRequestConfig[] = [];
  api.defaults.adapter = async (config) => {
    requests.push(config);
    const reply = replies.shift() ?? { status: 200, data: {} };
    if (reply === "network-error") {
      throw new AxiosError("Network Error", "ERR_NETWORK", config);
    }
    const response: AxiosResponse = {
      data: reply.data,
      status: reply.status,
      statusText: "",
      headers: {},
      config,
    };
    if (reply.status >= 400) {
      throw new AxiosError("Request failed", "ERR_BAD_RESPONSE", config, null, response);
    }
    return response;
  };
  return requests;
}

const session = {
  token: "old-access" as string | null,
  refreshAccessToken: jest.fn<Promise<string | null>, []>(),
  onSessionExpired: jest.fn(),
};

beforeEach(() => {
  session.token = "old-access";
  session.refreshAccessToken.mockReset();
  session.onSessionExpired.mockReset();
  configureApiSession({
    getAccessToken: () => session.token,
    refreshAccessToken: session.refreshAccessToken,
    onSessionExpired: session.onSessionExpired,
  });
});

it("sends the access token on normal requests but not on auth endpoints", async () => {
  const requests = fakeServer([{ status: 200 }, { status: 200 }]);

  await api.get("/transactions");
  await api.post("/auth/login", {});

  expect(requests[0].headers.Authorization).toBe("Bearer old-access");
  expect(requests[1].headers.Authorization).toBeUndefined();
});

it("refreshes once on 401 and retries the request with the new token", async () => {
  const requests = fakeServer([{ status: 401 }, { status: 200, data: { ok: true } }]);
  session.refreshAccessToken.mockResolvedValue("new-access");

  const response = await api.get("/me");

  expect(response.data).toEqual({ ok: true });
  expect(session.refreshAccessToken).toHaveBeenCalledTimes(1);
  expect(requests[1].headers.Authorization).toBe("Bearer new-access");
  expect(session.onSessionExpired).not.toHaveBeenCalled();
});

it("ends the session when the token can't be refreshed", async () => {
  fakeServer([{ status: 401, data: { detail: "Not authenticated." } }]);
  session.refreshAccessToken.mockResolvedValue(null);

  await expect(api.get("/me")).rejects.toMatchObject({ status: 401 });
  expect(session.onSessionExpired).toHaveBeenCalledTimes(1);
});

it("does not loop when the retried request is also rejected", async () => {
  fakeServer([{ status: 401 }, { status: 401 }]);
  session.refreshAccessToken.mockResolvedValue("new-access");

  await expect(api.get("/me")).rejects.toBeInstanceOf(ApiError);
  expect(session.refreshAccessToken).toHaveBeenCalledTimes(1);
});

it("never refreshes for a 401 from an auth endpoint (e.g. wrong password)", async () => {
  fakeServer([{ status: 401, data: { detail: "Incorrect email or password." } }]);

  await expect(api.post("/auth/login", {})).rejects.toEqual(
    new ApiError("Incorrect email or password.", 401),
  );
  expect(session.refreshAccessToken).not.toHaveBeenCalled();
});

it("turns failures into ApiError with the server's message", async () => {
  fakeServer([{ status: 422, data: { detail: "Category not found." } }, "network-error"]);

  await expect(api.post("/transactions", {})).rejects.toMatchObject({
    message: "Category not found.",
    status: 422,
  });
  await expect(api.get("/transactions")).rejects.toMatchObject({
    message: NETWORK_ERROR_MESSAGE,
    status: undefined,
  });
});
