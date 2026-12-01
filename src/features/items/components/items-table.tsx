"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { PackageIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table/data-table";
import { DataTableActionBar } from "@/components/data-table/data-table-action-bar";
import { DataTableExportButton } from "@/components/data-table/data-table-export-button";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/components/data-table/use-data-table";
import {
  useDataTableState,
  type DataTableState,
} from "@/components/data-table/use-data-table-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { useCan } from "@/features/auth/hooks";
import { ITEM_EXPORT_LIMIT, itemQueries, itemsApi } from "@/features/items/api";
import { getItemColumns, getItemExportColumns } from "@/features/items/components/item-columns";
import { NewItemButton } from "@/features/items/components/new-item-button";
import { useDeleteItems } from "@/features/items/hooks";
import {
  ITEM_CATEGORY_LABELS,
  ITEM_FILTER_KEYS,
  ITEM_STATUS_LABELS,
  type Item,
} from "@/features/items/schemas";
import { datedFilename, exportRows, type ExportFormat } from "@/lib/export";
import { useTranslations } from "@/lib/i18n/react";
import type { MessageKey, Translate } from "@/lib/i18n/translate";

const NO_ITEMS: Item[] = [];

const FILTER_LABELS: Record<string, { label: MessageKey; values: Record<string, MessageKey> }> = {
  status: { label: "items.fields.status", values: ITEM_STATUS_LABELS },
  category: { label: "items.fields.category", values: ITEM_CATEGORY_LABELS },
};

/** 'Search "kopi" · Status: Active, Draft · 23 items', printed under the PDF heading. */
function describeView(t: Translate, state: DataTableState, total: number): string {
  const parts: string[] = [];
  if (state.search) parts.push(t("items.export.search", { query: state.search }));
  for (const [key, values] of Object.entries(state.filters)) {
    const filter = FILTER_LABELS[key];
    const names = values.map((value) => {
      const label = filter?.values[value];
      return label ? t(label) : value;
    });
    parts.push(`${filter ? t(filter.label) : key}: ${names.join(", ")}`);
  }
  parts.push(t("items.count", { count: total }));
  return parts.join(" · ");
}

export function ItemsTable() {
  const { t } = useTranslations();
  const state = useDataTableState({
    filterKeys: ITEM_FILTER_KEYS,
    defaultSort: [{ id: "updatedAt", desc: true }],
  });
  const query = useQuery({
    ...itemQueries.list(state.params),
    meta: { errorMessage: t("items.loadFailed") },
  });
  const columns = useMemo(() => getItemColumns(t), [t]);
  const exportColumns = useMemo(() => getItemExportColumns(t), [t]);
  const table = useDataTable({
    columns,
    data: query.data?.data ?? NO_ITEMS,
    rowCount: query.data?.meta.totalRecords ?? 0,
    state,
    getRowId: (item) => item.id,
    enableRowSelection: true,
  });
  const canDelete = useCan({ permission: "items.delete" });
  const removeMany = useDeleteItems();

  /** Exports every row matching the current search and filters, not just this page. */
  async function exportMatching(format: ExportFormat) {
    const result = await itemsApi.list({ ...state.params, page: 1, pageSize: ITEM_EXPORT_LIMIT });
    await exportRows(format, result.data, exportColumns, {
      filename: datedFilename("items"),
      title: t("items.title"),
      subtitle: describeView(t, state, result.meta.totalRecords),
    });
    if (result.meta.totalRecords > result.data.length) {
      toast.warning(t("items.export.partial", { count: result.data.length }), {
        description: t("items.export.partialHint", { total: result.meta.totalRecords }),
      });
    } else {
      toast.success(t("items.export.done", { count: result.data.length }));
    }
  }

  return (
    <DataTable
      table={table}
      caption={t("items.title")}
      isLoading={query.isPending}
      isFetching={query.isFetching}
      error={query.isError ? query.error : undefined}
      onRetry={() => void query.refetch()}
      toolbar={
        <DataTableToolbar table={table} state={state} searchPlaceholder={t("items.search")}>
          <DataTableExportButton
            onExport={exportMatching}
            disabled={!query.data || query.data.meta.totalRecords === 0}
          />
        </DataTableToolbar>
      }
      emptyState={
        state.isFiltered ? undefined : (
          <EmptyState
            icon={PackageIcon}
            title={t("items.empty.title")}
            description={t("items.empty.description")}
            action={<NewItemButton />}
          />
        )
      }
      actionBar={
        <DataTableActionBar table={table}>
          {(rows) => (
            <>
              <DataTableExportButton
                onExport={async (format) => {
                  await exportRows(
                    format,
                    rows.map((row) => row.original),
                    exportColumns,
                    {
                      filename: datedFilename("items-selected"),
                      title: t("items.title"),
                      subtitle: t("items.export.selected", { count: rows.length }),
                    },
                  );
                  toast.success(t("items.export.done", { count: rows.length }));
                }}
              />
              {canDelete ? (
                <ConfirmDialog
                  title={t("items.delete.manyTitle", { count: rows.length })}
                  description={t("items.delete.manyDescription")}
                  confirmLabel={t("common.delete")}
                  destructive
                  onConfirm={async () => {
                    await removeMany.mutateAsync(rows.map((row) => row.original.id));
                    table.resetRowSelection();
                  }}
                >
                  <Button variant="destructive" size="sm">
                    <Trash2Icon aria-hidden />
                    {t("common.delete")}
                  </Button>
                </ConfirmDialog>
              ) : null}
            </>
          )}
        </DataTableActionBar>
      }
    />
  );
}
