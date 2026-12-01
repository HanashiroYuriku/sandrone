import { z } from "zod";

import { dataSchema, paginatedSchema } from "@/lib/schemas";

export const ITEM_STATUSES = ["active", "draft", "archived"] as const;
export const ITEM_CATEGORIES = ["food", "beverage", "merchandise", "service"] as const;

export const itemStatusSchema = z.enum(ITEM_STATUSES);
export const itemCategorySchema = z.enum(ITEM_CATEGORIES);

export type ItemStatus = z.infer<typeof itemStatusSchema>;
export type ItemCategory = z.infer<typeof itemCategorySchema>;

export const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
  active: "Active",
  draft: "Draft",
  archived: "Archived",
};

export const ITEM_CATEGORY_LABELS: Record<ItemCategory, string> = {
  food: "Food",
  beverage: "Beverage",
  merchandise: "Merchandise",
  service: "Service",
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
 * validates the same rules again; its field errors map back onto these fields.
 */
export const itemFormSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Enter a SKU.")
    .max(24, "Keep the SKU under 24 characters.")
    .regex(/^[A-Z0-9-]+$/, "Use capital letters, numbers and dashes only."),
  name: z.string().trim().min(2, "Enter a name of at least 2 characters.").max(80),
  category: itemCategorySchema,
  status: itemStatusSchema,
  price: requiredNumber("Enter a price.").pipe(
    z
      .number()
      .nonnegative("The price can't be negative.")
      .max(1_000_000_000, "That price is too high."),
  ),
  stock: requiredNumber("Enter the stock, or 0.").pipe(
    z.number().int("Stock is a whole number.").min(0, "Stock can't be negative."),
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
