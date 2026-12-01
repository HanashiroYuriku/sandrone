"use client";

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
import { NewItemButton } from "@/features/items/components/new-item-button";
import { useDeleteItems } from "@/features/items/hooks";
import { itemColumns, itemExportColumns } from "@/features/items/components/item-columns";
import {
  ITEM_CATEGORY_LABELS,
  ITEM_FILTER_KEYS,
  ITEM_STATUS_LABELS,
  type Item,
} from "@/features/items/schemas";
import { datedFilename, exportRows, type ExportFormat } from "@/lib/export";
import { formatNumber } from "@/lib/utils";

const NO_ITEMS: Item[] = [];

const FILTER_LABELS: Record<string, { label: string; values: Record<string, string> }> = {
  status: { label: "Status", values: ITEM_STATUS_LABELS },
  category: { label: "Category", values: ITEM_CATEGORY_LABELS },
};

/** "Search "kopi" · Status: Active, Draft · 23 items", printed under the PDF heading. */
function describeView(state: DataTableState, total: number): string {
  const parts: string[] = [];
  if (state.search) parts.push(`Search "${state.search}"`);
  for (const [key, values] of Object.entries(state.filters)) {
    const filter = FILTER_LABELS[key];
    const names = values.map((value) => filter?.values[value] ?? value);
    parts.push(`${filter?.label ?? key}: ${names.join(", ")}`);
  }
  parts.push(`${formatNumber(total)} ${total === 1 ? "item" : "items"}`);
  return parts.join(" · ");
}

export function ItemsTable() {
  const state = useDataTableState({
    filterKeys: ITEM_FILTER_KEYS,
    defaultSort: [{ id: "updatedAt", desc: true }],
  });
  const query = useQuery({
    ...itemQueries.list(state.params),
    meta: { errorMessage: "Couldn't load items" },
  });
  const table = useDataTable({
    columns: itemColumns,
    data: query.data?.data ?? NO_ITEMS,
    rowCount: query.data?.meta.total ?? 0,
    state,
    getRowId: (item) => item.id,
    enableRowSelection: true,
  });
  const canDelete = useCan({ permission: "items.delete" });
  const removeMany = useDeleteItems();

  /** Exports every row matching the current search and filters, not just this page. */
  async function exportMatching(format: ExportFormat) {
    const result = await itemsApi.list({ ...state.params, page: 1, pageSize: ITEM_EXPORT_LIMIT });
    await exportRows(format, result.data, itemExportColumns, {
      filename: datedFilename("items"),
      title: "Items",
      subtitle: describeView(state, result.meta.total),
    });
    if (result.meta.total > result.data.length) {
      toast.warning(`Exported the first ${formatNumber(result.data.length)} items`, {
        description: `${formatNumber(result.meta.total)} match. Narrow the filters to export the rest.`,
      });
    } else {
      toast.success(`Exported ${formatNumber(result.data.length)} items`);
    }
  }

  return (
    <DataTable
      table={table}
      caption="Items"
      isLoading={query.isPending}
      isFetching={query.isFetching}
      error={query.isError ? query.error : undefined}
      onRetry={() => void query.refetch()}
      toolbar={
        <DataTableToolbar table={table} state={state} searchPlaceholder="Search name or SKU…">
          <DataTableExportButton
            onExport={exportMatching}
            disabled={!query.data || query.data.meta.total === 0}
          />
        </DataTableToolbar>
      }
      emptyState={
        state.isFiltered ? undefined : (
          <EmptyState
            icon={PackageIcon}
            title="No items yet"
            description="Items you add to the catalog are listed here."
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
                    itemExportColumns,
                    {
                      filename: datedFilename("items-selected"),
                      title: "Items",
                      subtitle: `${formatNumber(rows.length)} selected items`,
                    },
                  );
                  toast.success(`Exported ${formatNumber(rows.length)} items`);
                }}
              />
              {canDelete ? (
                <ConfirmDialog
                  title={`Delete ${formatNumber(rows.length)} items?`}
                  description="They are removed from the catalog and the kiosk. This can't be undone."
                  confirmLabel="Delete"
                  destructive
                  onConfirm={async () => {
                    await removeMany.mutateAsync(rows.map((row) => row.original.id));
                    table.resetRowSelection();
                  }}
                >
                  <Button variant="destructive" size="sm">
                    <Trash2Icon aria-hidden />
                    Delete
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
