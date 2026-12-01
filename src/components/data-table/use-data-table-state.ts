"use client";

import { useCallback, useMemo } from "react";
import {
  createParser,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  useQueryStates,
  type HistoryOptions,
} from "nuqs";

import { parseSort, serializeSort } from "@/lib/list-query";
import type { ListParams, SortParam } from "@/types/api";

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

const sortParser = createParser<SortParam[]>({
  parse: (value) => {
    const sort = parseSort(value);
    return sort.length > 0 ? sort : null;
  },
  serialize: serializeSort,
  eq: (a, b) => serializeSort(a) === serializeSort(b),
});

const filterParser = parseAsArrayOf(parseAsString, ",").withDefault([]);

function withPrefix(parsers: object, prefix: string): Record<string, string> | undefined {
  if (!prefix) return undefined;
  return Object.fromEntries(Object.keys(parsers).map((key) => [key, `${prefix}${key}`]));
}

export interface DataTableStateOptions {
  /** Ids of the columns that are faceted filters. Each becomes a URL param. */
  filterKeys?: readonly string[];
  defaultSort?: readonly SortParam[];
  defaultPageSize?: number;
  /** Prefix for every URL param, when one page shows two tables (e.g. "orders_"). */
  prefix?: string;
  /**
   * `replace` (default) keeps the back button for leaving the page; `push` makes every
   * page, sort and filter change a history entry.
   */
  history?: HistoryOptions;
}

export interface DataTableState {
  /** 1-based. */
  page: number;
  pageSize: number;
  sort: SortParam[];
  search: string;
  filters: Record<string, string[]>;
  /** Everything above in the shape list endpoints take; use it as the query key. */
  params: ListParams;
  /** True when a search or filter narrows the list (not sorting or paging). */
  isFiltered: boolean;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  setSort: (sort: SortParam[]) => void;
  setSearch: (search: string) => void;
  setFilter: (key: string, values: string[]) => void;
  /** Clears search and filters; keeps sort and page size. */
  resetFilters: () => void;
}

/**
 * List state (page, page size, sort, search, faceted filters) kept in the URL, so a
 * filtered view can be bookmarked, shared and restored with the back button:
 *
 *   /items?page=2&sort=-price&q=kopi&status=active,draft
 *
 * Changing the search, a filter, the sort or the page size goes back to page 1.
 * Works in every build mode (shallow URL updates, no server round trip).
 */
export function useDataTableState({
  filterKeys = [],
  defaultSort = [],
  defaultPageSize = DEFAULT_PAGE_SIZE,
  prefix = "",
  history = "replace",
}: DataTableStateOptions = {}): DataTableState {
  // Callers usually pass array literals; key the parsers on their contents instead.
  const filterKeyList = filterKeys.join(",");
  const defaultSortKey = serializeSort(defaultSort);

  const listParsers = useMemo(
    () => ({
      page: parseAsInteger.withDefault(1),
      perPage: parseAsInteger.withDefault(defaultPageSize),
      sort: sortParser.withDefault(parseSort(defaultSortKey)),
      q: parseAsString.withDefault(""),
    }),
    [defaultPageSize, defaultSortKey],
  );

  const filterParsers = useMemo(
    () =>
      Object.fromEntries(
        filterKeyList
          .split(",")
          .filter(Boolean)
          .map((key) => [key, filterParser]),
      ) as Record<string, typeof filterParser>,
    [filterKeyList],
  );

  const listUrlKeys = useMemo(() => withPrefix(listParsers, prefix), [listParsers, prefix]);
  const filterUrlKeys = useMemo(() => withPrefix(filterParsers, prefix), [filterParsers, prefix]);

  const [list, setList] = useQueryStates(listParsers, { history, urlKeys: listUrlKeys });
  const [filters, setFilters] = useQueryStates(filterParsers, { history, urlKeys: filterUrlKeys });

  const page = Math.max(1, list.page);
  const pageSize = Math.max(1, list.perPage);
  const search = list.q;
  const sort = list.sort;

  const activeFilters = useMemo(
    () => Object.fromEntries(Object.entries(filters).filter(([, values]) => values.length > 0)),
    [filters],
  );

  const params = useMemo<ListParams>(
    () => ({
      page,
      pageSize,
      search: search || undefined,
      sort,
      filters: activeFilters,
    }),
    [page, pageSize, search, sort, activeFilters],
  );

  // `null` removes the param from the URL (back to the default).
  const setPage = useCallback(
    (next: number) => void setList({ page: next <= 1 ? null : next }),
    [setList],
  );
  const setPageSize = useCallback(
    (next: number) => void setList({ perPage: next, page: null }),
    [setList],
  );
  const setSort = useCallback(
    (next: SortParam[]) => void setList({ sort: next.length > 0 ? next : null, page: null }),
    [setList],
  );
  const setSearch = useCallback(
    (next: string) => void setList({ q: next.trim() || null, page: null }),
    [setList],
  );
  const setFilter = useCallback(
    (key: string, values: string[]) => {
      // Both updates land in the same URL change (nuqs batches calls in one tick).
      void setFilters({ [key]: values.length > 0 ? values : null });
      void setList({ page: null });
    },
    [setFilters, setList],
  );
  const resetFilters = useCallback(() => {
    void setFilters(Object.fromEntries(Object.keys(filterParsers).map((key) => [key, null])));
    void setList({ q: null, page: null });
  }, [filterParsers, setFilters, setList]);

  return {
    page,
    pageSize,
    sort,
    search,
    filters: activeFilters,
    params,
    isFiltered: search.length > 0 || Object.keys(activeFilters).length > 0,
    setPage,
    setPageSize,
    setSort,
    setSearch,
    setFilter,
    resetFilters,
  };
}
