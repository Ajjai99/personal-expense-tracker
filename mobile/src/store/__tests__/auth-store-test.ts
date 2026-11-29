import { ApiError } from "@/services/api-error";
import * as authApi from "@/services/auth-api";
import * as tokenStorage from "@/storage/token-storage";
import { useAuthStore } from "@/store/auth-store";
import { useFinanceStore } from "@/store/finance-store";
import { testCategories, testUser } from "@/test-utils/fixtures";

jest.mock("@/services/auth-api");
jest.mock("@/storage/token-storage");

const auth = jest.mocked(authApi);
const storage = jest.mocked(tokenStorage);

const tokens = (n: number) => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  tokenType: "bearer" as const,
  expiresIn: 900,
});

beforeEach(() => {
  jest.resetAllMocks();
  useAuthStore.setState({ status: "restoring", user: null, accessToken: null });
});

describe("restoreSession (app launch)", () => {
  it("is signed out when no refresh token is saved", async () => {
    storage.getRefreshToken.mockResolvedValue(null);
    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().status).toBe("signedOut");
    expect(auth.refresh).not.toHaveBeenCalled();
  });

  it("renews the saved session and loads the user", async () => {
    storage.getRefreshToken.mockResolvedValue("refresh-0");
    auth.refresh.mockResolvedValue(tokens(1));
    auth.getMe.mockResolvedValue(testUser);

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState()).toMatchObject({
      status: "signedIn",
      user: testUser,
      accessToken: "access-1",
    });
    // The rotated refresh token replaces the old one.
    expect(storage.saveRefreshToken).toHaveBeenCalledWith("refresh-1");
  });

  it("forgets a session the server rejected", async () => {
    storage.getRefreshToken.mockResolvedValue("refresh-0");
    auth.refresh.mockRejectedValue(new ApiError("Your session has expired.", 401));

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().status).toBe("signedOut");
    expect(storage.clearRefreshToken).toHaveBeenCalled();
  });

  it("keeps the saved token when the server is unreachable, to retry next launch", async () => {
    storage.getRefreshToken.mockResolvedValue("refresh-0");
    auth.refresh.mockRejectedValue(new ApiError("Can't reach the server."));

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().status).toBe("signedOut");
    expect(storage.clearRefreshToken).not.toHaveBeenCalled();
  });

  it("does nothing once the user has already signed in", async () => {
    useAuthStore.setState({ status: "signedIn", user: testUser });
    await useAuthStore.getState().restoreSession();

    expect(storage.getRefreshToken).not.toHaveBeenCalled();
    expect(useAuthStore.getState().status).toBe("signedIn");
  });
});

describe("refreshAccessToken", () => {
  it("shares one request between simultaneous callers (rotation-safe)", async () => {
    storage.getRefreshToken.mockResolvedValue("refresh-0");
    auth.refresh.mockResolvedValue(tokens(1));

    const results = await Promise.all([
      useAuthStore.getState().refreshAccessToken(),
      useAuthStore.getState().refreshAccessToken(),
      useAuthStore.getState().refreshAccessToken(),
    ]);

    expect(results).toEqual(["access-1", "access-1", "access-1"]);
    expect(auth.refresh).toHaveBeenCalledTimes(1);
  });
});

describe("login and logout", () => {
  it("logs in, stores the refresh token and clears any previous user's data", async () => {
    useFinanceStore.setState({ categories: testCategories, status: "ready" });
    auth.login.mockResolvedValue({ ...tokens(1), user: testUser });

    await useAuthStore.getState().login({ email: "ajjai@example.com", password: "pw" });

    expect(useAuthStore.getState().status).toBe("signedIn");
    expect(storage.saveRefreshToken).toHaveBeenCalledWith("refresh-1");
    expect(useFinanceStore.getState()).toMatchObject({ categories: [], status: "idle" });
  });

  it("lets login errors reach the form", async () => {
    auth.login.mockRejectedValue(new ApiError("Incorrect email or password.", 401));

    await expect(
      useAuthStore.getState().login({ email: "a@b.co", password: "x" }),
    ).rejects.toThrow("Incorrect email or password.");
    expect(storage.saveRefreshToken).not.toHaveBeenCalled();
  });

  it("logs out locally even if the server can't be reached", async () => {
    useAuthStore.setState({ status: "signedIn", user: testUser, accessToken: "access-1" });
    storage.getRefreshToken.mockResolvedValue("refresh-1");
    auth.logout.mockRejectedValue(new ApiError("Can't reach the server."));

    await useAuthStore.getState().logout();

    expect(useAuthStore.getState()).toMatchObject({
      status: "signedOut",
      user: null,
      accessToken: null,
    });
    expect(storage.clearRefreshToken).toHaveBeenCalled();
  });
});
