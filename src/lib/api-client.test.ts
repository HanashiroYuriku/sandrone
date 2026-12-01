import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import {
  API_ERROR_CODES,
  ApiError,
  createApiClient,
  getErrorMessage,
  type ApiClientConfig,
} from "@/lib/api-client";

const BASE = "https://api.test/v1";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** A client whose transport is a mock; `calls` records every request it received. */
function setup(config: Partial<ApiClientConfig> = {}, respond?: (request: Request) => Response) {
  const calls: Request[] = [];
  const fetch = vi.fn(async (input: RequestInfo | URL) => {
    const request = input as Request;
    calls.push(request);
    return respond ? respond(request) : json({ ok: true });
  });
  const client = createApiClient({
    baseUrl: BASE,
    authMode: "bearer",
    timeoutMs: 0,
    tenantHeader: "X-Tenant-ID",
    fetch: fetch as unknown as typeof globalThis.fetch,
    ...config,
  });
  return { client, calls, fetch };
}

/** A transport that never answers, like a stalled server; it only settles when aborted. */
const hang = ((request: Request) =>
  new Promise<Response>((_resolve, reject) => {
    const { signal } = request;
    if (signal.aborted) reject(signal.reason);
    else signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  })) as unknown as (request: Request) => Response;

async function catchError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (ApiError.is(error)) return error;
    throw error;
  }
  throw new Error("Expected the request to fail");
}

describe("requests", () => {
  it("joins the base URL and serializes query params", async () => {
    const { client, calls } = setup();
    await client.get("items", {
      query: {
        page: 2,
        search: "",
        tags: ["a", "b"],
        from: new Date("2026-12-01T00:00:00Z"),
        skip: undefined,
        none: null,
      },
    });
    expect(calls[0]?.url).toBe(
      `${BASE}/items?page=2&tags=a&tags=b&from=2026-12-01T00%3A00%3A00.000Z`,
    );
    expect(calls[0]?.method).toBe("GET");
  });

  it("sends plain bodies as JSON and keeps FormData as is", async () => {
    const { client, calls } = setup();
    await client.post("/items", { name: "Kopi" });
    expect(calls[0]?.headers.get("Content-Type")).toBe("application/json");
    expect(await calls[0]?.text()).toBe('{"name":"Kopi"}');

    const form = new FormData();
    form.set("file", "x");
    await client.post("/upload", form);
    expect(calls[1]?.headers.get("Content-Type")).toMatch(/^multipart\/form-data/);
  });

  it("returns undefined for 204", async () => {
    const { client } = setup({}, () => new Response(null, { status: 204 }));
    await expect(client.delete("/items/1")).resolves.toBeUndefined();
  });

  it("adds the bearer token and the tenant header", async () => {
    const { client, calls } = setup({ getAccessToken: () => "tok", getTenantId: () => "t-1" });
    await client.get("/me");
    expect(calls[0]?.headers.get("Authorization")).toBe("Bearer tok");
    expect(calls[0]?.headers.get("X-Tenant-ID")).toBe("t-1");
  });

  it("can send the token in another header, with another scheme or none", async () => {
    const custom = setup({
      getAccessToken: () => "abc",
      authHeader: "X-API-Key",
      authScheme: null,
    });
    await custom.client.get("/me");
    expect(custom.calls[0]?.headers.get("X-API-Key")).toBe("abc");
    expect(custom.calls[0]?.headers.has("Authorization")).toBe(false);

    const token = setup({ getAccessToken: () => "abc", authScheme: "Token" });
    await token.client.get("/me");
    expect(token.calls[0]?.headers.get("Authorization")).toBe("Token abc");
  });

  it("skips the token with skipAuth and the tenant with tenantId: null", async () => {
    const { client, calls } = setup({ getAccessToken: () => "tok", getTenantId: () => "t-1" });
    await client.post("/auth/login", {}, { skipAuth: true, tenantId: null });
    expect(calls[0]?.headers.has("Authorization")).toBe(false);
    expect(calls[0]?.headers.has("X-Tenant-ID")).toBe(false);
  });

  it("sends cookies and no token in cookie mode", async () => {
    const { client, calls } = setup({ authMode: "cookie", getAccessToken: () => "tok" });
    await client.get("/me");
    expect(calls[0]?.headers.has("Authorization")).toBe(false);
    expect(calls[0]?.credentials).toBe("include");
  });

  it("validates the response with a schema", async () => {
    const { client } = setup({}, () => json({ id: 1 }));
    await expect(client.get("/x", { schema: z.object({ id: z.number() }) })).resolves.toEqual({
      id: 1,
    });
    const error = await catchError(client.get("/x", { schema: z.object({ id: z.string() }) }));
    expect(error.code).toBe(API_ERROR_CODES.INVALID_RESPONSE);
  });
});

describe("errors", () => {
  it("normalizes record-shaped validation errors", async () => {
    const { client } = setup({}, () =>
      json(
        { message: "Invalid", code: "VALIDATION", errors: { sku: "Taken", price: ["Low"] } },
        422,
      ),
    );
    const error = await catchError(client.post("/items", {}));
    expect(error).toMatchObject({ status: 422, message: "Invalid", code: "VALIDATION" });
    expect(error.fieldErrors).toEqual({ sku: ["Taken"], price: ["Low"] });
    expect(error.isValidationError).toBe(true);
  });

  it("reads field errors from an errorField map too", async () => {
    const { client } = setup({}, () =>
      json(
        {
          status: "UNPROCESSABLE_ENTITY",
          message: "validation failed",
          errorField: { email: "Email must be a valid email address" },
        },
        422,
      ),
    );
    const error = await catchError(client.post("/auth/register", {}));
    expect(error.fieldErrors).toEqual({ email: ["Email must be a valid email address"] });
    expect(error.message).toBe("validation failed");
    // The envelope's status kind doubles as the error code.
    expect(error.code).toBe("UNPROCESSABLE_ENTITY");
  });

  it("normalizes array-shaped validation errors with nested paths", async () => {
    const { client } = setup({}, () =>
      json(
        {
          detail: "Bad lines",
          errors: [
            { path: ["lines", 0, "qty"], message: "Too many" },
            { field: "lines.0.qty", message: "Out of stock" },
          ],
        },
        400,
      ),
    );
    const error = await catchError(client.post("/orders", {}));
    expect(error.message).toBe("Bad lines");
    expect(error.fieldErrors).toEqual({ "lines.0.qty": ["Too many", "Out of stock"] });
    expect(error.isValidationError).toBe(true);
  });

  it("uses plain-text bodies and the status text as messages", async () => {
    const text = setup({}, () => new Response("Down for maintenance", { status: 503 }));
    expect((await catchError(text.client.get("/x"))).message).toBe("Down for maintenance");
    const empty = setup({}, () => new Response(null, { status: 404, statusText: "Not Found" }));
    const error = await catchError(empty.client.get("/x"));
    expect(error.message).toBe("Not Found");
    expect(error.isNotFound).toBe(true);
  });

  it("turns a failed fetch into a network error with status 0", async () => {
    const { client } = setup({}, () => {
      throw new TypeError("Failed to fetch");
    });
    const error = await catchError(client.get("/x"));
    expect(error.status).toBe(0);
    expect(error.code).toBe(API_ERROR_CODES.NETWORK_ERROR);
    expect(error.isNetworkError).toBe(true);
  });

  it("reports a timeout", async () => {
    // What fetch throws when `AbortSignal.timeout()` fires; real timers are left out so
    // the test doesn't depend on the runtime's timer scheduling.
    const { client } = setup({ timeoutMs: 30_000 }, () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    const error = await catchError(client.get("/slow"));
    expect(error.code).toBe(API_ERROR_CODES.TIMEOUT);
  });

  it("lets a caller's abort through untouched", async () => {
    const controller = new AbortController();
    const { client } = setup({}, hang);
    const pending = client.get("/x", { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("getErrorMessage falls back for unknown values", () => {
    expect(getErrorMessage(new Error("Boom"))).toBe("Boom");
    expect(getErrorMessage("plain")).toBe("plain");
    // The default language in tests (no browser) is siteConfig.defaultLocale, "id".
    expect(getErrorMessage(42)).toBe("Terjadi kesalahan.");
    expect(getErrorMessage(42, "Custom")).toBe("Custom");
    // The client's own errors carry message keys and are shown translated.
    expect(getErrorMessage(new Error("errors.network"))).toBe(
      "Tidak dapat menghubungi server. Periksa koneksi Anda.",
    );
  });
});

describe("401 handling", () => {
  it("refreshes once for concurrent 401s and retries each request", async () => {
    let token = "old";
    const refreshSession = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      token = "new";
      return true;
    });
    const { client, calls } = setup({ getAccessToken: () => token, refreshSession }, (request) =>
      request.headers.get("Authorization") === "Bearer new" ? json({ ok: true }) : json({}, 401),
    );

    await expect(Promise.all([client.get("/a"), client.get("/b")])).resolves.toEqual([
      { ok: true },
      { ok: true },
    ]);
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(calls.filter((call) => call.headers.get("Authorization") === "Bearer new")).toHaveLength(
      2,
    );
  });

  it("calls onSessionExpired when the refresh fails", async () => {
    const onSessionExpired = vi.fn();
    const { client } = setup({ refreshSession: async () => false, onSessionExpired }, () =>
      json({ message: "Expired" }, 401),
    );
    const error = await catchError(client.get("/me"));
    expect(error.isUnauthorized).toBe(true);
    expect(onSessionExpired).toHaveBeenCalledExactlyOnceWith(error);
  });

  it("does not refresh or expire the session for skipAuth requests", async () => {
    const refreshSession = vi.fn(async () => true);
    const onSessionExpired = vi.fn();
    const { client } = setup({ refreshSession, onSessionExpired }, () => json({}, 401));
    await catchError(client.post("/auth/login", {}, { skipAuth: true }));
    expect(refreshSession).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });
});

describe("interceptors and configure", () => {
  it("runs request, response and error interceptors, and can remove them", async () => {
    const seen: string[] = [];
    const { client } = setup({}, () => json({ message: "No" }, 400));
    const remove = client.use({
      onRequest: (request) => {
        seen.push("request");
        const headers = new Headers(request.headers);
        headers.set("X-Trace", "1");
        return new Request(request, { headers });
      },
      onResponse: () => void seen.push("response"),
      onError: (error) => void seen.push(`error:${error.status}`),
    });

    await catchError(client.get("/x"));
    expect(seen).toEqual(["request", "response", "error:400"]);

    remove();
    seen.length = 0;
    await catchError(client.get("/x"));
    expect(seen).toEqual([]);
  });

  it("applies configure() to later requests", async () => {
    const { client, calls } = setup();
    client.configure({ baseUrl: "https://other.test" });
    await client.get("/ping");
    expect(calls[0]?.url).toBe("https://other.test/ping");
    expect(client.config.baseUrl).toBe("https://other.test");
  });
});
