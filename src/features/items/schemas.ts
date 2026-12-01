import { z } from "zod";

import type { MessageKey } from "@/lib/i18n/translate";
import { dataSchema, paginatedSchema } from "@/lib/schemas";

export const ITEM_STATUSES = ["active", "draft", "archived"] as const;
export const ITEM_CATEGORIES = ["food", "beverage", "merchandise", "service"] as const;

export const itemStatusSchema = z.enum(ITEM_STATUSES);
export const itemCategorySchema = z.enum(ITEM_CATEGORIES);

export type ItemStatus = z.infer<typeof itemStatusSchema>;
export type ItemCategory = z.infer<typeof itemCategorySchema>;

/** Message keys of the status names; render with `t(ITEM_STATUS_LABELS[status])`. */
export const ITEM_STATUS_LABELS: Record<ItemStatus, MessageKey> = {
  active: "items.status.active",
  draft: "items.status.draft",
  archived: "items.status.archived",
};

/** Message keys of the category names; render with `t(ITEM_CATEGORY_LABELS[category])`. */
export const ITEM_CATEGORY_LABELS: Record<ItemCategory, MessageKey> = {
  food: "items.category.food",
  beverage: "items.category.beverage",
  merchandise: "items.category.merchandise",
  service: "items.category.service",
};

export const itemSchema = z.object({
  id: z.string().min(1),
  sku: z.string().min(1),
  name: z.string().min(1),
  category: itemCategorySchema,
  status: itemStatusSchema,
  /** In the smallest unit the currency shows (whole rupiah for IDR). */
  price: z.number().nonnegative(),
  stock: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const itemListResponseSchema = paginatedSchema(itemSchema);
export const itemResponseSchema = dataSchema(itemSchema);

export type Item = z.infer<typeof itemSchema>;

/** Accepts `null` (an empty number input) and reports it with `message`. */
function requiredNumber(message: string) {
  return z.union([z.number(), z.null()]).pipe(z.number({ error: message }));
}

/**
 * Create/edit form values, also the request body of POST and PATCH /items. The backend
 * validates the same rules again; its field errors map back onto these fields. Messages are
 * i18n keys, translated where the form shows them.
 */
export const itemFormSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "validation.skuRequired")
    .max(24, "validation.skuTooLong")
    .regex(/^[A-Z0-9-]+$/, "validation.skuFormat"),
  name: z.string().trim().min(2, "validation.nameTooShort").max(80, "validation.nameTooLong"),
  category: itemCategorySchema,
  status: itemStatusSchema,
  price: requiredNumber("validation.priceRequired").pipe(
    z
      .number()
      .nonnegative("validation.priceNegative")
      .max(1_000_000_000, "validation.priceTooHigh"),
  ),
  stock: requiredNumber("validation.stockRequired").pipe(
    z.number().int("validation.stockWhole").min(0, "validation.stockNegative"),
  ),
});

/** What the form holds: number inputs are `null` while empty. */
export type ItemFormInput = z.input<typeof itemFormSchema>;
/** What the form submits and the API receives. */
export type ItemFormValues = z.output<typeof itemFormSchema>;

export const bulkDeleteSchema = z.object({ ids: z.array(z.string().min(1)).min(1) });

/** Filter fields the list endpoint accepts; also the faceted filter column ids. */
export const ITEM_FILTER_KEYS = ["status", "category"] as const;

/** Fields the list endpoint can sort by. */
export const ITEM_SORT_FIELDS = [
  "sku",
  "name",
  "category",
  "status",
  "price",
  "stock",
  "updatedAt",
] as const;
