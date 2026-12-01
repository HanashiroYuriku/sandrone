"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { computeTotals, type OrderTotals } from "@/features/kiosk/pricing";
import type { Product } from "@/features/kiosk/schemas";

export interface CartLine {
  itemId: string;
  name: string;
  /** Unit price when added; the server re-prices the order at checkout. */
  price: number;
  quantity: number;
  /** Stock when added; `null` when not tracked. */
  maxQuantity: number | null;
}

interface CartState {
  lines: CartLine[];
  add: (product: Product) => void;
  increment: (itemId: string) => void;
  decrement: (itemId: string) => void;
  remove: (itemId: string) => void;
  clear: () => void;
  /** Puts back a previous cart, e.g. when a checkout fails. */
  restore: (lines: CartLine[]) => void;
}

function canAddOne(line: CartLine): boolean {
  return line.maxQuantity === null || line.quantity < line.maxQuantity;
}

/**
 * The kiosk cart. Kept in sessionStorage: it survives a reload of the till, but not
 * closing the tab, and never leaks into another tab's cart.
 */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (product) =>
        set((state) => {
          const existing = state.lines.find((line) => line.itemId === product.id);
          if (existing) {
            return {
              lines: state.lines.map((line) =>
                line.itemId === product.id && canAddOne(line)
                  ? { ...line, quantity: line.quantity + 1, maxQuantity: product.stock }
                  : line,
              ),
            };
          }
          if (product.stock !== null && product.stock < 1) return state;
          return {
            lines: [
              ...state.lines,
              {
                itemId: product.id,
                name: product.name,
                price: product.price,
                quantity: 1,
                maxQuantity: product.stock,
              },
            ],
          };
        }),
      increment: (itemId) =>
        set((state) => ({
          lines: state.lines.map((line) =>
            line.itemId === itemId && canAddOne(line)
              ? { ...line, quantity: line.quantity + 1 }
              : line,
          ),
        })),
      decrement: (itemId) =>
        set((state) => ({
          lines: state.lines.flatMap((line) => {
            if (line.itemId !== itemId) return [line];
            return line.quantity > 1 ? [{ ...line, quantity: line.quantity - 1 }] : [];
          }),
        })),
      remove: (itemId) =>
        set((state) => ({ lines: state.lines.filter((line) => line.itemId !== itemId) })),
      clear: () => set({ lines: [] }),
      restore: (previous) =>
        set((state) => {
          // The cashier may have started the next order meanwhile: merge, don't overwrite.
          const merged = previous.map((line) => {
            const added = state.lines.find((current) => current.itemId === line.itemId);
            return added ? { ...line, quantity: line.quantity + added.quantity } : line;
          });
          const extra = state.lines.filter(
            (current) => !previous.some((line) => line.itemId === current.itemId),
          );
          return { lines: [...merged, ...extra] };
        }),
    }),
    {
      name: "sandrone-kiosk-cart",
      storage: createJSONStorage(() => window.sessionStorage),
      partialize: (state) => ({ lines: state.lines }),
    },
  ),
);

export function useCartTotals(): OrderTotals {
  const lines = useCartStore((state) => state.lines);
  return computeTotals(lines);
}

/** Quantity of one product in the cart, for the badge on its tile. */
export function useCartQuantity(itemId: string): number {
  return useCartStore((state) => state.lines.find((line) => line.itemId === itemId)?.quantity ?? 0);
}
