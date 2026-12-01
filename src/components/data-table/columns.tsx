"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { Checkbox } from "@/components/ui/checkbox";
import type { Translate } from "@/lib/i18n/translate";

/**
 * Checkbox column for row selection. Put it first and pass `enableRowSelection` to
 * `useDataTable`. The header checkbox selects the current page. Pass `t` from
 * `useTranslations()` for the checkbox labels.
 */
export function getSelectColumn<TData>(t: Translate): ColumnDef<TData> {
  return {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() ? "indeterminate" : false)
        }
        onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked === true)}
        aria-label={t("dataTable.selectPage")}
        className="translate-y-0.5"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(checked === true)}
        aria-label={t("dataTable.selectRow")}
        className="translate-y-0.5"
      />
    ),
    enableSorting: false,
    enableHiding: false,
    meta: { className: "w-10" },
  };
}
