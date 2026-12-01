import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import {
  itemListResponseSchema,
  itemResponseSchema,
  type ItemFormValues,
} from "@/features/items/schemas";
import { apiClient } from "@/lib/api-client";
import { toListQuery } from "@/lib/list-query";
import type { Id, ListParams } from "@/types/api";

/** Largest page the export asks for. Keep it in line with the backend's limit. */
export const ITEM_EXPORT_LIMIT = 1000;

/**
 * Items endpoints. Adjust paths and payloads to your backend; components only use the
 * hooks in `hooks.ts`, which call these.
 */
export const itemsApi = {
  list: (params: ListParams, signal?: AbortSignal) =>
    apiClient.get("/items", {
      query: toListQuery(params),
      schema: itemListResponseSchema,
      signal,
    }),

  get: async (id: Id, signal?: AbortSignal) =>
    (
      await apiClient.get(`/items/${encodeURIComponent(id)}`, {
        schema: itemResponseSchema,
        signal,
      })
    ).data,

  create: async (values: ItemFormValues) =>
    (await apiClient.post("/items", values, { schema: itemResponseSchema })).data,

  update: async (id: Id, values: ItemFormValues) =>
    (
      await apiClient.patch(`/items/${encodeURIComponent(id)}`, values, {
        schema: itemResponseSchema,
      })
    ).data,

  remove: (id: Id) => apiClient.delete(`/items/${encodeURIComponent(id)}`),

  removeMany: (ids: Id[]) => apiClient.post<void>("/items/bulk-delete", { ids }),
};

/**
 * Query keys, from broad to narrow, so a mutation can invalidate exactly what it changed:
 * `itemKeys.all` (everything) → `itemKeys.lists()` (every list) → `itemKeys.list(params)`.
 */
export const itemKeys = {
  all: ["items"] as const,
  lists: () => [...itemKeys.all, "list"] as const,
  list: (params: ListParams) => [...itemKeys.lists(), params] as const,
  details: () => [...itemKeys.all, "detail"] as const,
  detail: (id: Id) => [...itemKeys.details(), id] as const,
};

export const itemQueries = {
  list: (params: ListParams) =>
    queryOptions({
      queryKey: itemKeys.list(params),
      queryFn: ({ signal }) => itemsApi.list(params, signal),
      // Keep the current rows on screen while the next page or filter loads.
      placeholderData: keepPreviousData,
    }),
  detail: (id: Id) =>
    queryOptions({
      queryKey: itemKeys.detail(id),
      queryFn: ({ signal }) => itemsApi.get(id, signal),
    }),
};
