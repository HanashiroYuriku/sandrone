import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createMockFetch,
  mockError,
  mockJson,
  mockSuccess,
  type MockHandler,
} from "@/mocks/mock-fetch";

beforeEach(() => {
  // The mock resolves relative URLs against the page origin.
  vi.stubGlobal("window", { location: { origin: "http://localhost:3000" } });
});

const handlers: MockHandler[] = [
  {
    method: "GET",
    path: "/items/:id",
    handle: ({ params, query }) => mockJson({ id: params.id, view: query.get("view") }),
  },
  {
    method: "POST",
    path: "/items",
    handle: async ({ body }) => mockJson({ received: await body() }, 201),
  },
  {
    method: "GET",
    path: "/boom",
    handle: () => {
      throw new Error("bug in handler");
    },
  },
];

const mockFetch = createMockFetch({
  baseUrl: "http://localhost:8080/api",
  handlers,
  latency: [0, 0],
});

describe("createMockFetch", () => {
  it("strips the base path and passes path params and query", async () => {
    const response = await mockFetch("http://localhost:8080/api/items/a%20b?view=full");
    expect(await response.json()).toEqual({ id: "a b", view: "full" });
  });

  it("matches a trailing slash and the method", async () => {
    const response = await mockFetch("http://localhost:8080/api/items/", {
      method: "POST",
      body: JSON.stringify({ name: "Kopi" }),
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ received: { name: "Kopi" } });
  });

  it("answers 404 with NOT_FOUND for unknown routes", async () => {
    const response = await mockFetch("http://localhost:8080/api/nothing", { method: "DELETE" });
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: "NOT_FOUND" });
  });

  it("turns a crashing handler into a 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await mockFetch("http://localhost:8080/api/boom");
    expect(response.status).toBe(500);
  });

  it("rejects when the request is aborted during the simulated latency", async () => {
    const slow = createMockFetch({
      baseUrl: "http://localhost:8080/api",
      handlers,
      latency: [1000, 1000],
    });
    const controller = new AbortController();
    const pending = slow("http://localhost:8080/api/items/1", { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("mockError builds the error envelope", async () => {
    const response = mockError(422, "Invalid", { code: "VALIDATION", errors: { a: ["b"] } });
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      status: "UNPROCESSABLE_ENTITY",
      message: "Invalid",
      code: "VALIDATION",
      errorField: { a: "b" },
      requestId: expect.any(String),
    });
  });

  it("mockSuccess builds the success envelope", async () => {
    const response = mockSuccess([1], {
      httpStatus: 201,
      message: "Created",
      meta: { totalRecords: 1 },
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      status: "SUCCESS",
      message: "Created",
      data: [1],
      meta: { totalRecords: 1 },
    });
  });
});
