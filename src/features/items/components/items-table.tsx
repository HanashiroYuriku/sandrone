"use client";

import { useQuery } from "@tanstack/react-query";
import { DownloadIcon, PackageIcon } from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table/data-table";
import { DataTableActionBar } from "@/components/data-table/data-table-action-bar";
import { DataTableExportButton } from "@/components/data-table/data-table-export-button";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/components/data-table/use-data-table";
import { useDataTableState } from "@/components/data-table/use-data-table-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ITEM_EXPORT_LIMIT, itemQueries, itemsApi } from "@/features/items/api";
import { itemColumns, itemExportColumns } from "@/features/items/components/item-columns";
import { ITEM_FILTER_KEYS, type Item } from "@/features/items/schemas";
import { datedFilename, exportCsv } from "@/lib/export";
import { formatNumber } from "@/lib/utils";

const NO_ITEMS: Item[] = [];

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

  /** Exports every row matching the current search and filters, not just this page. */
  async function exportMatching() {
    const result = await itemsApi.list({ ...state.params, page: 1, pageSize: ITEM_EXPORT_LIMIT });
    exportCsv(datedFilename("items"), result.data, itemExportColumns);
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
          />
        )
      }
      actionBar={
        <DataTableActionBar table={table}>
          {(rows) => (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                exportCsv(
                  datedFilename("items-selected"),
                  rows.map((row) => row.original),
                  itemExportColumns,
                );
                toast.success(`Exported ${formatNumber(rows.length)} items`);
              }}
            >
              <DownloadIcon aria-hidden />
              Export selected
            </Button>
          )}
        </DataTableActionBar>
      }
    />
  );
}
