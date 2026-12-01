import { beforeEach, describe, expect, it, vi } from "vitest";

import { authMockHandlers, DEMO_PASSWORD } from "@/features/auth/mock-handlers";
import {
  type ApiUser,
  meResponseSchema,
  toAuthUser,
  tokenResponseSchema,
} from "@/features/auth/schemas";
import { ApiError, createApiClient } from "@/lib/api-client";
import { createMockFetch } from "@/mocks/mock-fetch";

/*
 * The auth schemas against the mock API, which follows docs/API-CONTRACT.md: if either
 * drifts from the contract, these fail.
 */

const BASE = "http://localhost:8000/api/v1";

function memoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => [...store.keys()][index] ?? null,
    removeItem: (key) => void store.delete(key),
    setItem: (key, value) => void store.set(key, String(value)),
  };
}

beforeEach(() => {
  vi.stubGlobal("window", {
    location: { origin: "http://localhost:3000" },
    localStorage: memoryStorage(),
  });
});

function client() {
  return createApiClient({
    baseUrl: BASE,
    authMode: "bearer",
    timeoutMs: 0,
    tenantHeader: "X-Tenant-ID",
    fetch: createMockFetch({ baseUrl: BASE, handlers: authMockHandlers, latency: [0, 0] }),
  });
}

async function login(api: ReturnType<typeof client>, email = "manager@seleniasync.com") {
  const { data } = await api.post(
    "/auth/login",
    { email, password: DEMO_PASSWORD },
    { schema: tokenResponseSchema, skipAuth: true },
  );
  if (!data) throw new Error("Expected tokens");
  return data;
}

describe("auth contract", () => {
  it("logs in with tokens only, then reads the user from /users/me", async () => {
    const api = client();
    const tokens = await login(api);
    expect(tokens).toMatchObject({ tokenType: "Bearer", expiresIn: 900 });
    expect(tokens.refreshToken).toBeTruthy();

    const me = await api.get("/users/me", {
      schema: meResponseSchema,
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    const user = toAuthUser(me.data);
    expect(user).toMatchObject({ name: "Yuriku", roles: ["manager"] });
    expect(user.permissions).toContain("items.*");
  });

  it("rejects wrong credentials with the error envelope", async () => {
    const api = client();
    const error = await api
      .post("/auth/login", { email: "manager@seleniasync.com", password: "nope" })
      .catch((caught: unknown) => caught);
    expect(ApiError.is(error) && error.status).toBe(401);
    expect(ApiError.is(error) && error.code).toBe("INVALID_CREDENTIALS");
  });

  it("rotates the refresh token: a spent token is refused", async () => {
    const api = client();
    const { refreshToken } = await login(api);
    const options = { schema: tokenResponseSchema, skipAuth: true } as const;

    const refreshed = await api.post("/auth/refresh", { refreshToken }, options);
    expect(refreshed.data?.refreshToken).toBeTruthy();
    expect(refreshed.data?.refreshToken).not.toBe(refreshToken);

    const reused = await api
      .post("/auth/refresh", { refreshToken }, options)
      .catch((caught: unknown) => caught);
    expect(ApiError.is(reused) && reused.status).toBe(401);
  });

  it("logout revokes the refresh token", async () => {
    const api = client();
    const { refreshToken } = await login(api);
    await api.post("/auth/logout", { refreshToken }, { skipAuth: true });
    const after = await api
      .post("/auth/refresh", { refreshToken }, { skipAuth: true })
      .catch((caught: unknown) => caught);
    expect(ApiError.is(after) && after.status).toBe(401);
  });
});

describe("toAuthUser", () => {
  const base: ApiUser = {
    id: "1",
    username: "riku",
    email: "riku@seleniasync.com",
    role: "cashier",
  };

  it("uses the display name, or the username without one", () => {
    expect(toAuthUser({ ...base, displayName: "Riku" }).name).toBe("Riku");
    expect(toAuthUser({ ...base, displayName: "  " }).name).toBe("riku");
    expect(toAuthUser(base).name).toBe("riku");
  });

  it("derives permissions from the role unless the API sends them", () => {
    expect(toAuthUser(base).permissions).toEqual(["kiosk.access", "items.read"]);
    expect(toAuthUser({ ...base, permissions: ["reports.read"] }).permissions).toEqual([
      "reports.read",
    ]);
    expect(toAuthUser({ ...base, role: "unknown" }).permissions).toEqual([]);
  });

  it("defaults tenants to none", () => {
    expect(toAuthUser(base).tenants).toEqual([]);
  });
});
