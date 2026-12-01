import { describe, expect, it, vi } from "vitest";

import { isRetryable, processQueue, type QueuedOrder } from "@/features/kiosk/offline-queue";
import type { Order } from "@/features/kiosk/schemas";
import { ApiError } from "@/lib/api-client";
import { createIdbStorage } from "@/lib/idb-storage";
import { createId } from "@/lib/utils";

function queued(id: string, status: QueuedOrder["status"] = "pending"): QueuedOrder {
  return {
    id,
    payload: { lines: [{ itemId: "item-0001", quantity: 1 }], paymentMethod: "cash" },
    totals: { subtotal: 10_000, tax: 1_100, total: 11_100, itemCount: 1 },
    queuedAt: "2026-12-01T03:00:00.000Z",
    status,
    attempts: 0,
  };
}

function receipt(id: string): Order {
  return {
    id: `order-${id}`,
    number: `A-${id}`,
    subtotal: 10_000,
    tax: 1_100,
    total: 11_100,
    itemCount: 1,
    paymentMethod: "cash",
    createdAt: "2026-12-01T03:00:00.000Z",
  };
}

function fakeStore() {
  return { remove: vi.fn(), markAttempt: vi.fn(), markFailed: vi.fn() };
}

describe("isRetryable", () => {
  it("retries connection problems, server errors and rate limits", () => {
    expect(isRetryable(new ApiError({ status: 0, message: "Offline" }))).toBe(true);
    expect(isRetryable(new ApiError({ status: 503, message: "Down" }))).toBe(true);
    expect(isRetryable(new ApiError({ status: 408, message: "Timeout" }))).toBe(true);
    expect(isRetryable(new ApiError({ status: 429, message: "Slow down" }))).toBe(true);
    expect(isRetryable(new TypeError("Failed to fetch"))).toBe(true);
  });

  it("treats refusals as final", () => {
    expect(isRetryable(new ApiError({ status: 409, message: "Sold out" }))).toBe(false);
    expect(isRetryable(new ApiError({ status: 422, message: "Invalid" }))).toBe(false);
    expect(isRetryable(new ApiError({ status: 403, message: "Forbidden" }))).toBe(false);
  });
});

describe("processQueue", () => {
  it("sends pending orders oldest first with their own key and removes them", async () => {
    const store = fakeStore();
    const send = vi.fn(async (order: QueuedOrder) => receipt(order.id));
    const result = await processQueue([queued("a"), queued("b")], send, store);

    expect(send.mock.calls.map(([order]) => order.id)).toEqual(["a", "b"]);
    expect(store.remove.mock.calls).toEqual([["a"], ["b"]]);
    expect(result).toEqual({ sent: [receipt("a"), receipt("b")], failed: [], interrupted: false });
  });

  it("stops at a connection error and keeps the order for later", async () => {
    const store = fakeStore();
    const send = vi.fn(async (order: QueuedOrder) => {
      if (order.id === "b") throw new ApiError({ status: 0, message: "Unable to reach" });
      return receipt(order.id);
    });
    const result = await processQueue([queued("a"), queued("b"), queued("c")], send, store);

    expect(send).toHaveBeenCalledTimes(2);
    expect(store.remove).toHaveBeenCalledExactlyOnceWith("a");
    expect(store.markAttempt).toHaveBeenCalledExactlyOnceWith("b", "Unable to reach");
    expect(result.interrupted).toBe(true);
  });

  it("marks refused orders failed and carries on", async () => {
    const store = fakeStore();
    const send = vi.fn(async (order: QueuedOrder) => {
      if (order.id === "a") throw new ApiError({ status: 409, message: "Kopi just sold out." });
      return receipt(order.id);
    });
    const result = await processQueue([queued("a"), queued("b")], send, store);

    expect(store.markFailed).toHaveBeenCalledExactlyOnceWith("a", "Kopi just sold out.");
    expect(store.remove).toHaveBeenCalledExactlyOnceWith("b");
    expect(result.failed.map((order) => order.id)).toEqual(["a"]);
    expect(result.interrupted).toBe(false);
  });

  it("skips orders already refused", async () => {
    const send = vi.fn(async (order: QueuedOrder) => receipt(order.id));
    await processQueue([queued("a", "failed"), queued("b")], send, fakeStore());
    expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "b" }));
  });
});

describe("createIdbStorage without IndexedDB", () => {
  it("keeps values in memory, so the app works without persistence", async () => {
    const storage = createIdbStorage("test");
    expect(await storage.getItem("queue")).toBeNull();
    await storage.setItem("queue", '{"orders":[]}');
    expect(await storage.getItem("queue")).toBe('{"orders":[]}');
    await storage.removeItem("queue");
    expect(await storage.getItem("queue")).toBeNull();
  });
});

describe("createId", () => {
  it("returns unique ids, with or without crypto.randomUUID", () => {
    const ids = new Set(Array.from({ length: 50 }, () => createId()));
    expect(ids.size).toBe(50);

    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(createId()).toMatch(/^[0-9a-f]{32}$/);
  });
});
