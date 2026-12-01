"use client";

import { useState, type ReactNode } from "react";
import type { Table } from "@tanstack/react-table";
import { SearchIcon, XIcon } from "lucide-react";

import { DataTableFacetedFilter } from "@/components/data-table/data-table-faceted-filter";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import type { DataTableState } from "@/components/data-table/use-data-table-state";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { useTranslations } from "@/lib/i18n/react";

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  state: DataTableState;
  /** Hide the search box for lists the backend can't search. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Delay between the last keystroke and the request. */
  searchDebounceMs?: number;
  /** Right-aligned actions next to the view options, e.g. an export button. */
  children?: ReactNode;
}

/**
 * Search, one faceted filter per column with `meta.filterOptions`, a reset button and
 * the column visibility menu.
 */
export function DataTableToolbar<TData>({
  table,
  state,
  searchable = true,
  searchPlaceholder,
  searchDebounceMs = 300,
  children,
}: DataTableToolbarProps<TData>) {
  const { t } = useTranslations();
  const placeholder = searchPlaceholder ?? t("dataTable.search");
  // The input updates on every keystroke; the URL (and the request) once typing pauses.
  const [input, setInput] = useState(state.search);
  const [syncedSearch, setSyncedSearch] = useState(state.search);
  if (syncedSearch !== state.search) {
    // The search changed elsewhere (reset button, back button): show it.
    setSyncedSearch(state.search);
    setInput(state.search);
  }
  const commitSearch = useDebouncedCallback(state.setSearch, searchDebounceMs);

  const filterColumns = table
    .getAllLeafColumns()
    .filter((column) => column.columnDef.meta?.filterOptions && column.getCanFilter());

  function reset() {
    commitSearch.cancel();
    setInput("");
    state.resetFilters();
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {searchable ? (
          <InputGroup className="h-8 w-full sm:w-64">
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              value={input}
              placeholder={placeholder}
              aria-label={placeholder.replace(/(…|\.\.\.)$/, "")}
              onChange={(event) => {
                setInput(event.target.value);
                commitSearch.run(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") commitSearch.flush();
                if (event.key === "Escape" && input) {
                  event.preventDefault();
                  commitSearch.cancel();
                  setInput("");
                  state.setSearch("");
                }
              }}
            />
            {input ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label={t("dataTable.clearSearch")}
                  onClick={() => {
                    commitSearch.cancel();
                    setInput("");
                    state.setSearch("");
                  }}
                >
                  <XIcon aria-hidden />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        ) : null}

        {filterColumns.map((column) => (
          <DataTableFacetedFilter
            key={column.id}
            column={column}
            title={column.columnDef.meta?.label ?? column.id}
            options={column.columnDef.meta?.filterOptions ?? []}
          />
        ))}

        {state.isFiltered || input ? (
          <Button variant="ghost" size="sm" onClick={reset}>
            {t("dataTable.reset")}
            <XIcon aria-hidden />
          </Button>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        {children}
        <DataTableViewOptions table={table} />
      </div>
    </div>
  );
}
