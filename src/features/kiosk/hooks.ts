"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { dashboardKeys } from "@/features/dashboard/api";
import { itemKeys } from "@/features/items/api";
import { kioskApi, kioskQueries } from "@/features/kiosk/api";
import type { CheckoutPayload } from "@/features/kiosk/schemas";
import { useCartStore } from "@/features/kiosk/store";

/**
 * Optimistic checkout: the cart clears and the tiles' stock drops the moment the
 * cashier taps "Charge", so the next customer can be served while the request runs.
 * If the server refuses (sold out, offline), both are rolled back and a toast explains why.
 */
export function useCheckout() {
  const queryClient = useQueryClient();
  const productsKey = kioskQueries.products().queryKey;

  return useMutation({
    mutationFn: (payload: CheckoutPayload) => kioskApi.checkout(payload),
    meta: { errorMessage: "Checkout failed, the cart was restored" },
    onMutate: async (payload) => {
      // Stop a background refetch from overwriting the optimistic stock.
      await queryClient.cancelQueries({ queryKey: productsKey });
      const previousProducts = queryClient.getQueryData(productsKey);
      const previousCart = useCartStore.getState().lines;

      queryClient.setQueryData(productsKey, (products) =>
        products?.map((product) => {
          const line = payload.lines.find((candidate) => candidate.itemId === product.id);
          return line && product.stock !== null
            ? { ...product, stock: Math.max(0, product.stock - line.quantity) }
            : product;
        }),
      );
      useCartStore.getState().clear();
      return { previousProducts, previousCart };
    },
    onError: (_error, _payload, context) => {
      if (!context) return;
      queryClient.setQueryData(productsKey, context.previousProducts);
      useCartStore.getState().restore(context.previousCart);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: productsKey }),
        // Stock and sales changed: lists and the dashboard refetch next time they show.
        queryClient.invalidateQueries({ queryKey: itemKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });
}
