import { queryOptions } from "@tanstack/react-query";

import {
  orderResponseSchema,
  productsResponseSchema,
  type CheckoutPayload,
} from "@/features/kiosk/schemas";
import { apiClient } from "@/lib/api-client";

export const kioskApi = {
  /** Every item that can be sold right now (active), with its stock. */
  products: async (signal?: AbortSignal) =>
    (await apiClient.get("/kiosk/products", { schema: productsResponseSchema, signal })).data,

  /**
   * `idempotencyKey` identifies the sale: sending it again (a retry after a timeout, the
   * offline queue, a second kiosk tab) returns the same order instead of charging twice.
   */
  checkout: async (payload: CheckoutPayload, idempotencyKey: string) =>
    (
      await apiClient.post("/orders", payload, {
        schema: orderResponseSchema,
        headers: { "Idempotency-Key": idempotencyKey },
        // Fail fast so a slow network falls back to the offline queue quickly.
        timeoutMs: 15_000,
      })
    ).data,
};

export const kioskKeys = {
  all: ["kiosk"] as const,
  products: () => [...kioskKeys.all, "products"] as const,
};

export const kioskQueries = {
  products: () =>
    queryOptions({
      queryKey: kioskKeys.products(),
      queryFn: ({ signal }) => kioskApi.products(signal),
      // Stock changes as other tills sell; refresh in the background every minute.
      refetchInterval: 60_000,
    }),
};
