import { z } from "zod";

/**
 * Zod versions of the envelopes in `src/types/api.ts`. Pass them as `schema` to the API
 * client so responses are validated and typed in one step:
 *
 *   apiClient.get("/items", { schema: paginatedSchema(itemSchema) })
 */

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().min(0),
  pageCount: z.number().int().min(0),
});

export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({ data: z.array(item), meta: paginationMetaSchema });
}

export function dataSchema<T extends z.ZodType>(item: T) {
  return z.object({ data: item });
}
