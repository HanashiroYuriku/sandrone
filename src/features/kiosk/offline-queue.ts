"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { OrderTotals } from "@/features/kiosk/pricing";
import type { CheckoutPayload, Order } from "@/features/kiosk/schemas";
import { ApiError, getErrorMessage } from "@/lib/api-client";
import { createIdbStorage } from "@/lib/idb-storage";

/**
 * Orders taken while the kiosk can't reach the server. They live in IndexedDB, so they
 * survive reloads and a closed browser, and are sent in order once the connection is back
 * (see `useOrderQueueSync`). Each keeps its idempotency key, so a repeat send never
 * creates a second order.
 */

export interface QueuedOrder {
  /** The idempotency key; also the queue entry's id. */
  id: string;
  payload: CheckoutPayload;
  /** What the customer was shown, for the waiting list and the receipt. */
  totals: OrderTotals;
  queuedAt: string;
  /** `failed`: the server refused it (e.g. sold out); sending again won't help. */
  status: "pending" | "failed";
  attempts: number;
  error?: string;
}

interface OrderQueueState {
  orders: QueuedOrder[];
  /** False until IndexedDB has been read: don't send or show counts before that. */
  hydrated: boolean;
  enqueue: (order: Omit<QueuedOrder, "status" | "attempts" | "queuedAt">) => QueuedOrder;
  remove: (id: string) => void;
  markAttempt: (id: string, error: string) => void;
  markFailed: (id: string, error: string) => void;
}

export const useOrderQueueStore = create<OrderQueueState>()(
  persist(
    (set) => ({
      orders: [],
      hydrated: false,
      enqueue: (order) => {
        const queued: QueuedOrder = {
          ...order,
          status: "pending",
          attempts: 0,
          queuedAt: new Date().toISOString(),
        };
        set((state) => ({ orders: [...state.orders, queued] }));
        return queued;
      },
      remove: (id) => set((state) => ({ orders: state.orders.filter((order) => order.id !== id) })),
      markAttempt: (id, error) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === id ? { ...order, attempts: order.attempts + 1, error } : order,
          ),
        })),
      markFailed: (id, error) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === id
              ? { ...order, status: "failed", attempts: order.attempts + 1, error }
              : order,
          ),
        })),
    }),
    {
      name: "sandrone-order-queue",
      storage: createJSONStorage(() => createIdbStorage()),
      partialize: (state) => ({ orders: state.orders }),
      onRehydrateStorage: () => () => useOrderQueueStore.setState({ hydrated: true }),
    },
  ),
);

/**
 * Whether a failed send is worth repeating later: no connection, a timeout, a server
 * error or rate limiting. Anything else (validation, sold out, forbidden) is final.
 */
export function isRetryable(error: unknown): boolean {
  if (!ApiError.is(error)) return true;
  return (
    error.isNetworkError || error.isServerError || error.status === 408 || error.status === 429
  );
}

export interface FlushResult {
  sent: Order[];
  /** Orders the server refused during this flush. */
  failed: QueuedOrder[];
  /** True when the flush stopped early because the server is still unreachable. */
  interrupted: boolean;
}

type Send = (order: QueuedOrder) => Promise<Order>;

/**
 * Sends pending orders oldest first, one at a time. Stops at the first retryable error
 * (the server is probably still down) and keeps that order; marks refused orders failed
 * and carries on with the next one.
 */
export async function processQueue(
  orders: readonly QueuedOrder[],
  send: Send,
  store: Pick<OrderQueueState, "remove" | "markAttempt" | "markFailed">,
): Promise<FlushResult> {
  const result: FlushResult = { sent: [], failed: [], interrupted: false };
  for (const order of orders) {
    if (order.status !== "pending") continue;
    try {
      result.sent.push(await send(order));
      store.remove(order.id);
    } catch (error) {
      const message = getErrorMessage(error);
      if (isRetryable(error)) {
        store.markAttempt(order.id, message);
        result.interrupted = true;
        break;
      }
      store.markFailed(order.id, message);
      result.failed.push({ ...order, status: "failed", error: message });
    }
  }
  return result;
}

let flushing: Promise<FlushResult> | null = null;

/** Flushes the persisted queue. Concurrent calls in one tab share a single run. */
export function flushOrderQueue(send: Send): Promise<FlushResult> {
  flushing ??= processQueue(
    useOrderQueueStore.getState().orders,
    send,
    useOrderQueueStore.getState(),
  ).finally(() => {
    flushing = null;
  });
  return flushing;
}
