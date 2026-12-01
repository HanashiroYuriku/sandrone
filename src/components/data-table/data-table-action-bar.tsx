"use client";

import type { ReactNode } from "react";
import type { Row, Table } from "@tanstack/react-table";
import { XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatNumber } from "@/lib/utils";

interface DataTableActionBarProps<TData> {
  table: Table<TData>;
  /** Bulk actions for the selected rows. */
  children: (selectedRows: Row<TData>[]) => ReactNode;
}

/**
 * Floating bar shown while rows are selected, for bulk actions (export, delete, change
 * status). It sticks to the bottom of the viewport while the table scrolls.
 */
export function DataTableActionBar<TData>({ table, children }: DataTableActionBarProps<TData>) {
  const rows = table.getSelectedRowModel().rows;
  if (rows.length === 0) return null;

  return (
    <div
      role="toolbar"
      aria-label="Bulk actions"
      className="sticky bottom-4 z-10 mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border bg-popover p-2 text-popover-foreground shadow-lg"
    >
      <span className="px-2 text-sm font-medium whitespace-nowrap" aria-live="polite">
        {formatNumber(rows.length)} selected
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => table.resetRowSelection()}
        aria-label="Clear selection"
      >
        <XIcon aria-hidden />
      </Button>
      <Separator orientation="vertical" className="h-5" />
      {children(rows)}
    </div>
  );
}
