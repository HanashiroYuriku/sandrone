import { z } from "zod";

/**
 * Zod versions of the response shapes in docs/API-CONTRACT.md. Every response is an
 * envelope `{ status, message, data, meta?, requestId? }`; these schemas read the parts a
 * screen needs (`data`, `meta`) and ignore the rest. Pass them as `schema` to the API client
 * so responses are validated and typed in one step:
 *
 *   apiClient.get("/items", { schema: paginatedSchema(itemSchema) })
 */

export const paginationMetaSchema = z.object({
  totalRecords: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  currentPage: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasNext: z.boolean(),
  hasPrevious: z.boolean(),
});

export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({ data: z.array(item), meta: paginationMetaSchema });
}

export function dataSchema<T extends z.ZodType>(item: T) {
  return z.object({ data: item });
}

/** Builds `meta` from counts, the way a backend does (used by the mock API). */
export function buildPaginationMeta(
  totalRecords: number,
  currentPage: number,
  pageSize: number,
): z.infer<typeof paginationMetaSchema> {
  const totalPages = Math.ceil(totalRecords / pageSize);
  return {
    totalRecords,
    totalPages,
    currentPage,
    pageSize,
    hasNext: currentPage < totalPages,
    hasPrevious: currentPage > 1,
  };
}
