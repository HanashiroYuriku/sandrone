import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { itemListResponseSchema } from "@/features/items/schemas";
import { apiClient } from "@/lib/api-client";
import { toListQuery } from "@/lib/list-query";
import type { ListParams } from "@/types/api";

/** Largest page the export asks for. Keep it in line with the backend's limit. */
export const ITEM_EXPORT_LIMIT = 1000;

export const itemsApi = {
  list: (params: ListParams, signal?: AbortSignal) =>
    apiClient.get("/items", {
      query: toListQuery(params),
      schema: itemListResponseSchema,
      signal,
    }),
};

/**
 * Query keys, from broad to narrow, so a mutation can invalidate exactly what it changed:
 * `itemKeys.all` (everything) → `itemKeys.lists()` (every list) → `itemKeys.list(params)`.
 */
export const itemKeys = {
  all: ["items"] as const,
  lists: () => [...itemKeys.all, "list"] as const,
  list: (params: ListParams) => [...itemKeys.lists(), params] as const,
};

export const itemQueries = {
  list: (params: ListParams) =>
    queryOptions({
      queryKey: itemKeys.list(params),
      queryFn: ({ signal }) => itemsApi.list(params, signal),
      // Keep the current rows on screen while the next page or filter loads.
      placeholderData: keepPreviousData,
    }),
};
