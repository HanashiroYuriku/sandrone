import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api-client";
import { makeQueryClient } from "@/lib/query-client";

function retry(failureCount: number, error: unknown): boolean {
  const option = makeQueryClient().getDefaultOptions().queries?.retry;
  if (typeof option !== "function") throw new Error("Expected a retry function");
  return option(failureCount, error as Error);
}

describe("query retry policy", () => {
  it("retries network and server errors up to twice", () => {
    const network = new ApiError({ status: 0, message: "Offline" });
    const server = new ApiError({ status: 503, message: "Down" });
    expect(retry(0, network)).toBe(true);
    expect(retry(1, server)).toBe(true);
    expect(retry(2, server)).toBe(false);
  });

  it("does not retry client errors, except timeouts and rate limits", () => {
    expect(retry(0, new ApiError({ status: 404, message: "" }))).toBe(false);
    expect(retry(0, new ApiError({ status: 422, message: "" }))).toBe(false);
    expect(retry(0, new ApiError({ status: 408, message: "" }))).toBe(true);
    expect(retry(0, new ApiError({ status: 429, message: "" }))).toBe(true);
  });

  it("does not retry a response that failed its schema", () => {
    expect(retry(0, new ApiError({ status: 200, message: "", code: "INVALID_RESPONSE" }))).toBe(
      false,
    );
  });

  it("retries unknown errors", () => {
    expect(retry(0, new Error("?"))).toBe(true);
  });

  it("never retries mutations", () => {
    expect(makeQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
  });
});
