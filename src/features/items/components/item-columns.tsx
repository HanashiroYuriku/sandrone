"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArchiveIcon, CircleCheckIcon, CircleDashedIcon, type LucideIcon } from "lucide-react";

import { getSelectColumn } from "@/components/data-table/columns";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { ItemRowActions } from "@/features/items/components/item-row-actions";
import {
  ITEM_CATEGORIES,
  ITEM_CATEGORY_LABELS,
  ITEM_STATUSES,
  ITEM_STATUS_LABELS,
  type Item,
  type ItemStatus,
} from "@/features/items/schemas";
import type { ExportColumn } from "@/lib/export";
import { useTranslations } from "@/lib/i18n/react";
import type { Translate } from "@/lib/i18n/translate";
import { cn, formatCurrency, formatDate, formatNumber } from "@/lib/utils";

const STATUS_STYLES: Record<ItemStatus, { icon: LucideIcon; className: string }> = {
  active: { icon: CircleCheckIcon, className: "text-success" },
  draft: { icon: CircleDashedIcon, className: "text-warning" },
  archived: { icon: ArchiveIcon, className: "text-muted-foreground" },
};

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  const { t } = useTranslations();
  const { icon: Icon, className } = STATUS_STYLES[status];
  return (
    <Badge variant="outline" className="gap-1 font-normal">
      <Icon aria-hidden className={cn("size-3", className)} />
      {t(ITEM_STATUS_LABELS[status])}
    </Badge>
  );
}

/** Table columns in the active language. Build them with `useMemo(() => getItemColumns(t), [t])`. */
export function getItemColumns(t: Translate): ColumnDef<Item>[] {
  return [
    getSelectColumn<Item>(t),
    {
      accessorKey: "sku",
      header: ({ column }) => <DataTableColumnHeader column={column} />,
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">{row.original.sku}</span>
      ),
      meta: { label: t("items.fields.sku") },
    },
    {
      accessorKey: "name",
      header: ({ column }) => <DataTableColumnHeader column={column} />,
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      enableHiding: false,
      meta: { label: t("items.fields.name") },
    },
    {
      accessorKey: "category",
      header: ({ column }) => <DataTableColumnHeader column={column} />,
      cell: ({ row }) => t(ITEM_CATEGORY_LABELS[row.original.category]),
      meta: {
        label: t("items.fields.category"),
        filterOptions: ITEM_CATEGORIES.map((value) => ({
          value,
          label: t(ITEM_CATEGORY_LABELS[value]),
        })),
      },
    },
    {
      accessorKey: "status",
      header: ({ column }) => <DataTableColumnHeader column={column} />,
      cell: ({ row }) => <ItemStatusBadge status={row.original.status} />,
      meta: {
        label: t("items.fields.status"),
        filterOptions: ITEM_STATUSES.map((value) => ({
          value,
          label: t(ITEM_STATUS_LABELS[value]),
          icon: STATUS_STYLES[value].icon,
        })),
      },
    },
    {
      accessorKey: "price",
      header: ({ column }) => <DataTableColumnHeader column={column} />,
      cell: ({ row }) => <span className="numeric">{formatCurrency(row.original.price)}</span>,
      meta: { label: t("items.fields.price"), className: "text-right" },
    },
    {
      accessorKey: "stock",
      header: ({ column }) => <DataTableColumnHeader column={column} />,
      cell: ({ row }) =>
        row.original.category === "service" ? (
          <span className="text-muted-foreground" aria-label={t("items.stockNotTracked")}>
            —
          </span>
        ) : (
          <span className={cn("numeric", row.original.stock === 0 && "text-destructive")}>
            {formatNumber(row.original.stock)}
          </span>
        ),
      meta: { label: t("items.fields.stock"), className: "text-right" },
    },
    {
      accessorKey: "updatedAt",
      header: ({ column }) => <DataTableColumnHeader column={column} />,
      cell: ({ row }) => (
        <time dateTime={row.original.updatedAt} className="text-muted-foreground">
          {formatDate(row.original.updatedAt)}
        </time>
      ),
      meta: { label: t("items.fields.updated") },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">{t("common.actions")}</span>,
      cell: ({ row }) => <ItemRowActions item={row.original} />,
      enableSorting: false,
      enableHiding: false,
      meta: { className: "w-12 text-right" },
    },
  ];
}

/**
 * Columns of the CSV, Excel and PDF exports, with headers in the active language. Values
 * stay raw (numbers, ISO dates); `type` tells Excel to keep them as numbers and dates, and
 * PDF how to format them.
 */
export function getItemExportColumns(t: Translate): ExportColumn<Item>[] {
  return [
    { header: t("items.fields.sku"), value: (item) => item.sku },
    { header: t("items.fields.name"), value: (item) => item.name, width: 32 },
    {
      header: t("items.fields.category"),
      value: (item) => t(ITEM_CATEGORY_LABELS[item.category]),
    },
    { header: t("items.fields.status"), value: (item) => t(ITEM_STATUS_LABELS[item.status]) },
    { header: t("items.fields.price"), value: (item) => item.price, type: "currency" },
    {
      header: t("items.fields.stock"),
      value: (item) => (item.category === "service" ? null : item.stock),
      type: "number",
    },
    { header: t("items.fields.updatedAt"), value: (item) => item.updatedAt, type: "datetime" },
  ];
}
