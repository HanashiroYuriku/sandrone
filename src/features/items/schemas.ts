import { z } from "zod";

import { paginatedSchema } from "@/lib/schemas";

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

export type Item = z.infer<typeof itemSchema>;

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
