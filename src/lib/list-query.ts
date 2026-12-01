import type { QueryParams } from "@/lib/api-client";
import type { ListParams, SortParam } from "@/types/api";

/**
 * How list params travel to the backend. One convention, used by every list endpoint
 * (and by the mock backend), so adapting to your API means changing this file only:
 *
 *   ?page=2&pageSize=20&search=kopi&sort=-updatedAt,name&status=active,draft
 *
 * `sort` is a comma-separated list of fields, `-` prefix for descending. Each filter is
 * one comma-separated param named after its field.
 */

export function serializeSort(sort: readonly SortParam[]): string {
  return sort.map((item) => `${item.desc ? "-" : ""}${item.id}`).join(",");
}

export function parseSort(value: string | null | undefined): SortParam[] {
  if (!value) return [];
  return value
    .split(",")
    .map((token) => token.trim())
    .filter((token) => token.length > 0 && token !== "-")
    .map((token) =>
      token.startsWith("-") ? { id: token.slice(1), desc: true } : { id: token, desc: false },
    );
}

export function toListQuery(params: ListParams): QueryParams {
  const query: QueryParams = {
    page: params.page,
    pageSize: params.pageSize,
    search: params.search?.trim() || undefined,
    sort: params.sort?.length ? serializeSort(params.sort) : undefined,
  };
  for (const [field, values] of Object.entries(params.filters ?? {})) {
    if (values.length > 0) query[field] = values.join(",");
  }
  return query;
}

export interface ParseListQueryOptions {
  /** Filter fields to read. Unknown params are ignored. */
  filterKeys?: readonly string[];
  defaultPageSize?: number;
  maxPageSize?: number;
}

/** The inverse of `toListQuery`, for mock handlers or a backend-for-frontend. */
export function parseListQuery(
  query: URLSearchParams,
  { filterKeys = [], defaultPageSize = 10, maxPageSize = 100 }: ParseListQueryOptions = {},
): Required<ListParams> {
  const toPositiveInt = (value: string | null, fallback: number) => {
    const parsed = Number.parseInt(value ?? "", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };

  const filters: Record<string, string[]> = {};
  for (const key of filterKeys) {
    const values = (query.get(key) ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (values.length > 0) filters[key] = values;
  }

  return {
    page: toPositiveInt(query.get("page"), 1),
    pageSize: Math.min(toPositiveInt(query.get("pageSize"), defaultPageSize), maxPageSize),
    search: query.get("search")?.trim() ?? "",
    sort: parseSort(query.get("sort")),
    filters,
  };
}
