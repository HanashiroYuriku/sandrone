"use client";

import { useCallback, useEffect } from "react";
import {
  onlineManager,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { dashboardKeys } from "@/features/dashboard/api";
import { itemKeys } from "@/features/items/api";
import { kioskApi, kioskQueries } from "@/features/kiosk/api";
import {
  flushOrderQueue,
  isRetryable,
  useOrderQueueStore,
  type QueuedOrder,
} from "@/features/kiosk/offline-queue";
import { computeTotals } from "@/features/kiosk/pricing";
import type { CheckoutPayload, Order } from "@/features/kiosk/schemas";
import { useCartStore, type CartLine } from "@/features/kiosk/store";
import { createId, formatNumber } from "@/lib/utils";

export type CheckoutResult =
  | { status: "sent"; order: Order }
  /** No connection: saved in the offline queue, sent later. */
  | { status: "queued"; order: QueuedOrder };

export interface CheckoutInput {
  lines: readonly CartLine[];
  paymentMethod: CheckoutPayload["paymentMethod"];
}

/** Sales change stock, item lists and the dashboard: refetch them. */
function invalidateSales(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: kioskQueries.products().queryKey }),
    queryClient.invalidateQueries({ queryKey: itemKeys.all }),
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
  ]);
}

/**
 * Optimistic checkout: the cart clears and the tiles' stock drops the moment the cashier
 * taps "Charge", so the next customer can be served while the request runs.
 *
 * - Sent: the receipt shows the server's order.
 * - No connection (offline, timeout, server down): the sale goes to the offline queue and
 *   is sent later with the same idempotency key; the cart stays cleared.
 * - Refused (sold out, removed item): cart and stock are rolled back, with a toast.
 */
export function useCheckout() {
  const queryClient = useQueryClient();
  const productsKey = kioskQueries.products().queryKey;

  return useMutation({
    // Handle "offline" here instead of letting React Query pause the mutation.
    networkMode: "always",
    mutationFn: async ({ lines, paymentMethod }: CheckoutInput): Promise<CheckoutResult> => {
      const id = createId();
      const payload: CheckoutPayload = {
        lines: lines.map(({ itemId, quantity }) => ({ itemId, quantity })),
        paymentMethod,
        placedAt: new Date().toISOString(),
      };
      const queue = (): CheckoutResult => ({
        status: "queued",
        order: useOrderQueueStore.getState().enqueue({ id, payload, totals: computeTotals(lines) }),
      });

      if (!onlineManager.isOnline()) return queue();
      try {
        return { status: "sent", order: await kioskApi.checkout(payload, id) };
      } catch (error) {
        if (isRetryable(error)) return queue();
        throw error;
      }
    },
    meta: { errorMessage: "Checkout failed, the cart was restored" },
    onMutate: async ({ lines }) => {
      // Stop a background refetch from overwriting the optimistic stock.
      await queryClient.cancelQueries({ queryKey: productsKey });
      const previousProducts = queryClient.getQueryData(productsKey);
      const previousCart = useCartStore.getState().lines;

      queryClient.setQueryData(productsKey, (products) =>
        products?.map((product) => {
          const line = lines.find((candidate) => candidate.itemId === product.id);
          return line && product.stock !== null
            ? { ...product, stock: Math.max(0, product.stock - line.quantity) }
            : product;
        }),
      );
      useCartStore.getState().clear();
      return { previousProducts, previousCart };
    },
    onError: (_error, _input, context) => {
      if (!context) return;
      queryClient.setQueryData(productsKey, context.previousProducts);
      useCartStore.getState().restore(context.previousCart);
    },
    onSettled: (result) => {
      // A queued sale hasn't reached the server: keep the optimistic stock until it does.
      if (result?.status === "queued") return;
      return invalidateSales(queryClient);
    },
  });
}

const SYNC_INTERVAL_MS = 30_000;

/**
 * Sends the offline queue: once IndexedDB has loaded, whenever the browser comes back
 * online, and every 30 seconds while orders wait. Mount once on kiosk screens.
 * Returns `syncNow` for a manual "Sync now" button.
 */
export function useOrderQueueSync() {
  const queryClient = useQueryClient();
  const hydrated = useOrderQueueStore((state) => state.hydrated);
  const pending = useOrderQueueStore(
    (state) => state.orders.filter((order) => order.status === "pending").length,
  );

  const syncNow = useCallback(async () => {
    if (!onlineManager.isOnline()) return;
    const result = await flushOrderQueue((order) => kioskApi.checkout(order.payload, order.id));
    if (result.sent.length > 0) {
      toast.success(
        result.sent.length === 1
          ? "1 offline order sent"
          : `${formatNumber(result.sent.length)} offline orders sent`,
      );
      await invalidateSales(queryClient);
    }
    if (result.failed.length > 0) {
      toast.error(
        result.failed.length === 1
          ? "1 offline order was refused"
          : `${formatNumber(result.failed.length)} offline orders were refused`,
        { description: "Open the waiting orders to see why." },
      );
    }
  }, [queryClient]);

  useEffect(() => {
    if (!hydrated || pending === 0) return;
    void syncNow();
    const interval = window.setInterval(() => void syncNow(), SYNC_INTERVAL_MS);
    const unsubscribe = onlineManager.subscribe((online) => {
      if (online) void syncNow();
    });
    return () => {
      window.clearInterval(interval);
      unsubscribe();
    };
  }, [hydrated, pending, syncNow]);

  return { syncNow };
}
