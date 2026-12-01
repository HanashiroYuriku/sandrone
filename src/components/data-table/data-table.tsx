"use client";

import type { ReactNode } from "react";
import { flexRender, type Table as TanstackTable } from "@tanstack/react-table";
import { SearchXIcon } from "lucide-react";

import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

interface DataTableProps<TData> {
  table: TanstackTable<TData>;
  /** First load, no rows yet: shows skeleton rows. */
  isLoading?: boolean;
  /** Refetching with the previous rows on screen (use `placeholderData: keepPreviousData`). */
  isFetching?: boolean;
  /** A failed query. Shown instead of the rows, with a retry when `onRetry` is given. */
  error?: unknown;
  onRetry?: () => void;
  /** Shown when the list is empty. Defaults to a generic "No results". */
  emptyState?: ReactNode;
  /** Usually `<DataTableToolbar>`. */
  toolbar?: ReactNode;
  /** Usually `<DataTableActionBar>`. */
  actionBar?: ReactNode;
  pageSizeOptions?: readonly number[];
  /** Accessible name for the table, e.g. "Items". */
  caption?: string;
  /** Row density for this table; otherwise inherited from the nearest `data-density`. */
  density?: "compact" | "comfortable";
  className?: string;
}

/**
 * Renders a table built with `useDataTable`: header, body (with loading, empty and error
 * states), pagination, and the toolbar and action bar slots.
 */
export function DataTable<TData>({
  table,
  isLoading = false,
  isFetching = false,
  error,
  onRetry,
  emptyState,
  toolbar,
  actionBar,
  pageSizeOptions,
  caption,
  density,
  className,
}: DataTableProps<TData>) {
  const { t } = useTranslations();
  const columns = table.getVisibleLeafColumns();
  const rows = table.getRowModel().rows;
  const hasError = error !== undefined && error !== null;
  const skeletonRows = Math.min(table.getState().pagination.pageSize, 10);

  let body: ReactNode;
  if (hasError && rows.length === 0) {
    body = (
      <TableRow className="hover:bg-transparent">
        <TableCell colSpan={columns.length} className="whitespace-normal">
          <ErrorState error={error} onRetry={onRetry} retrying={isFetching} />
        </TableCell>
      </TableRow>
    );
  } else if (isLoading && rows.length === 0) {
    body = Array.from({ length: skeletonRows }, (_, rowIndex) => (
      <TableRow key={rowIndex} className="hover:bg-transparent">
        {columns.map((column) => (
          <TableCell key={column.id} className={column.columnDef.meta?.className}>
            <Skeleton className="h-4 w-full max-w-32" />
          </TableCell>
        ))}
      </TableRow>
    ));
  } else if (rows.length === 0) {
    body = (
      <TableRow className="hover:bg-transparent">
        <TableCell colSpan={columns.length} className="whitespace-normal">
          {emptyState ?? (
            <EmptyState
              icon={SearchXIcon}
              title={t("dataTable.noResults")}
              description={t("dataTable.noResultsDescription")}
            />
          )}
        </TableCell>
      </TableRow>
    );
  } else {
    body = rows.map((row) => (
      <TableRow key={row.id} data-state={row.getIsSelected() ? "selected" : undefined}>
        {row.getVisibleCells().map((cell) => (
          <TableCell key={cell.id} className={cell.column.columnDef.meta?.className}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </TableCell>
        ))}
      </TableRow>
    ));
  }

  return (
    <div className={cn("flex flex-col gap-3", className)} data-density={density}>
      {toolbar}
      <div
        className={cn(
          "overflow-hidden rounded-lg border transition-opacity",
          isFetching && !isLoading && "opacity-60",
        )}
        aria-busy={isLoading || isFetching || undefined}
      >
        <Table aria-label={caption}>
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className={header.column.columnDef.meta?.className}
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>{body}</TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} pageSizeOptions={pageSizeOptions} />
      {actionBar}
    </div>
  );
}
