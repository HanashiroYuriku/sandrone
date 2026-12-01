"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

interface DataTableSkeletonProps {
  columnCount: number;
  rowCount?: number;
  /** Number of filter buttons to sketch next to the search box. */
  filterCount?: number;
  className?: string;
}

/**
 * Placeholder for a whole data table (toolbar, rows, pagination). Use it as the Suspense
 * fallback around a table, or while the page waits for its first data.
 */
export function DataTableSkeleton({
  columnCount,
  rowCount = 10,
  filterCount = 2,
  className,
}: DataTableSkeletonProps) {
  const { t } = useTranslations();
  return (
    <div
      className={cn("flex flex-col gap-3", className)}
      role="status"
      aria-label={t("dataTable.loading")}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-1 items-center gap-2">
          <Skeleton className="h-8 w-full sm:w-64" />
          {Array.from({ length: filterCount }, (_, index) => (
            <Skeleton key={index} className="hidden h-8 w-24 sm:block" />
          ))}
        </div>
        <Skeleton className="h-8 w-20" />
      </div>
      <div className="overflow-hidden rounded-lg border">
        {Array.from({ length: rowCount + 1 }, (_, row) => (
          <div
            key={row}
            className={cn(
              "flex density-row items-center gap-4 border-b px-3 last:border-0",
              row === 0 && "bg-muted/40",
            )}
          >
            {Array.from({ length: columnCount }, (_, column) => (
              <Skeleton key={column} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-64" />
      </div>
    </div>
  );
}
