import { z } from "zod";

import { itemCategorySchema } from "@/features/items/schemas";
import type { MessageKey } from "@/lib/i18n/translate";
import { dataSchema } from "@/lib/schemas";

/** A sellable catalog entry as the kiosk sees it. */
export const productSchema = z.object({
  id: z.string().min(1),
  sku: z.string().min(1),
  name: z.string().min(1),
  category: itemCategorySchema,
  price: z.number().nonnegative(),
  /** `null` when stock isn't tracked (services). */
  stock: z.number().int().nullable(),
});

export const productsResponseSchema = dataSchema(z.array(productSchema));

export type Product = z.infer<typeof productSchema>;

export const PAYMENT_METHODS = ["cash", "card", "qris"] as const;
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

/** Message keys of the payment method names. */
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, MessageKey> = {
  cash: "kiosk.payment.cash",
  card: "kiosk.payment.card",
  qris: "kiosk.payment.qris",
};

/** Body of POST /orders. Prices are not sent: the server prices the order itself. */
export const checkoutSchema = z.object({
  lines: z
    .array(
      z.object({
        itemId: z.string().min(1),
        quantity: z.number().int().min(1).max(999),
      }),
    )
    .min(1, "validation.cartEmpty"),
  paymentMethod: paymentMethodSchema,
  /**
   * When the sale happened, for orders sent late from the offline queue. The server
   * should only accept a recent past time and use its own clock otherwise.
   */
  placedAt: z.iso.datetime().optional(),
});

export type CheckoutPayload = z.infer<typeof checkoutSchema>;

export const orderSchema = z.object({
  id: z.string().min(1),
  /** Short number printed on the receipt, e.g. "A-1042". */
  number: z.string().min(1),
  subtotal: z.number(),
  tax: z.number(),
  total: z.number(),
  itemCount: z.number().int(),
  paymentMethod: paymentMethodSchema,
  createdAt: z.iso.datetime(),
});

export const orderResponseSchema = dataSchema(orderSchema);

export type Order = z.infer<typeof orderSchema>;
