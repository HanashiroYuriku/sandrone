"use client";

import { useEffect, useMemo, useState } from "react";
import {
  functionalUpdate,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type Table,
  type VisibilityState,
} from "@tanstack/react-table";

import type { DataTableState } from "@/components/data-table/use-data-table-state";
import "@/components/data-table/types";

export interface UseDataTableOptions<TData> {
  columns: ColumnDef<TData>[];
  /** The current page's rows, as returned by the server. */
  data: TData[];
  /** Total matching rows across all pages; drives the page count. */
  rowCount: number;
  /** URL state from `useDataTableState`. */
  state: DataTableState;
  /** Stable row id (usually the entity id), so selection survives refetches. */
  getRowId: (row: TData) => string;
  enableRowSelection?: boolean;
  initialColumnVisibility?: VisibilityState;
}

/**
 * A TanStack table wired for server-side data: paging, sorting and filtering happen on
 * the backend (`manual*`), and their state lives in the URL via `useDataTableState`.
 * Column visibility and row selection are local. Selection is cleared whenever the
 * visible rows change (page, sort, search, filters), so bulk actions only ever act on
 * rows the user can see.
 */
export function useDataTable<TData>({
  columns,
  data,
  rowCount,
  state,
  getRowId,
  enableRowSelection = false,
  initialColumnVisibility = {},
}: UseDataTableOptions<TData>): Table<TData> {
  const [columnVisibility, setColumnVisibility] = useState(initialColumnVisibility);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // Reset selection when the result set changes. Adjusting state during render (instead
  // of in an effect) avoids rendering the stale selection first.
  const viewKey = JSON.stringify(state.params);
  const [selectionViewKey, setSelectionViewKey] = useState(viewKey);
  if (selectionViewKey !== viewKey) {
    setSelectionViewKey(viewKey);
    setRowSelection({});
  }

  const pagination = useMemo<PaginationState>(
    () => ({ pageIndex: state.page - 1, pageSize: state.pageSize }),
    [state.page, state.pageSize],
  );
  const sorting = state.sort satisfies SortingState;
  const columnFilters = useMemo<ColumnFiltersState>(
    () => Object.entries(state.filters).map(([id, value]) => ({ id, value })),
    [state.filters],
  );

  const pageCount = Math.max(1, Math.ceil(rowCount / state.pageSize));

  // A page past the end (rows were deleted, or a stale bookmark): go to the last page.
  const { page, setPage } = state;
  useEffect(() => {
    if (rowCount > 0 && page > pageCount) setPage(pageCount);
  }, [page, pageCount, rowCount, setPage]);

  // TanStack Table v8 returns a mutable instance; that is expected here.
  // eslint-disable-next-line react-hooks/incompatible-library
  return useReactTable({
    data,
    columns,
    getRowId,
    rowCount,
    state: { pagination, sorting, columnFilters, columnVisibility, rowSelection },
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    enableRowSelection,
    enableSortingRemoval: true,
    onPaginationChange: (updater) => {
      const next = functionalUpdate(updater, pagination);
      if (next.pageSize !== pagination.pageSize) state.setPageSize(next.pageSize);
      else state.setPage(next.pageIndex + 1);
    },
    onSortingChange: (updater) => state.setSort(functionalUpdate(updater, sorting)),
    onColumnFiltersChange: (updater) => {
      const next = functionalUpdate(updater, columnFilters);
      const ids = new Set([...columnFilters, ...next].map((filter) => filter.id));
      for (const id of ids) {
        const value = next.find((filter) => filter.id === id)?.value;
        state.setFilter(id, Array.isArray(value) ? value.map(String) : []);
      }
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
  });
}
