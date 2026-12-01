"use client";

import type { Column } from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon, EyeOffIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

interface DataTableColumnHeaderProps<TData, TValue> {
  column: Column<TData, TValue>;
  /** Defaults to the column's `meta.label`. */
  title?: string;
  className?: string;
}

/**
 * Header with a menu to sort and hide the column. Columns that can do neither render
 * plain text. Use it as the column's `header`:
 *
 *   header: ({ column }) => <DataTableColumnHeader column={column} />
 */
export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const { t } = useTranslations();
  const label = title ?? column.columnDef.meta?.label ?? column.id;
  const canSort = column.getCanSort();
  const canHide = column.getCanHide();

  if (!canSort && !canHide) {
    return <span className={className}>{label}</span>;
  }

  const sorted = column.getIsSorted();
  const SortIcon =
    sorted === "asc" ? ArrowUpIcon : sorted === "desc" ? ArrowDownIcon : ChevronsUpDownIcon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("-ml-2.5 data-[state=open]:bg-accent", className)}
        >
          {label}
          {canSort ? (
            <SortIcon aria-hidden className={cn(!sorted && "text-muted-foreground/70")} />
          ) : null}
          {sorted ? (
            <span className="sr-only">
              {sorted === "asc" ? t("dataTable.sortedAscending") : t("dataTable.sortedDescending")}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {canSort ? (
          <>
            <DropdownMenuItem onSelect={() => column.toggleSorting(false)}>
              <ArrowUpIcon aria-hidden />
              {t("dataTable.ascending")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => column.toggleSorting(true)}>
              <ArrowDownIcon aria-hidden />
              {t("dataTable.descending")}
            </DropdownMenuItem>
            {sorted ? (
              <DropdownMenuItem onSelect={() => column.clearSorting()}>
                <XIcon aria-hidden />
                {t("dataTable.clearSorting")}
              </DropdownMenuItem>
            ) : null}
          </>
        ) : null}
        {canSort && canHide ? <DropdownMenuSeparator /> : null}
        {canHide ? (
          <DropdownMenuItem onSelect={() => column.toggleVisibility(false)}>
            <EyeOffIcon aria-hidden />
            {t("dataTable.hideColumn")}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
