import type { RowData } from "@tanstack/react-table";
import type { LucideIcon } from "lucide-react";

export interface DataTableFilterOption {
  value: string;
  label: string;
  icon?: LucideIcon;
}

declare module "@tanstack/react-table" {
  // The type parameters must match TanStack's declaration for the merge to work.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Human-readable name for the column menu, view options and filter button. */
    label?: string;
    /**
     * Makes the column a multi-select faceted filter in the toolbar. The column id is the
     * filter key: it must be listed in `useDataTableState({ filterKeys })`.
     */
    filterOptions?: readonly DataTableFilterOption[];
    /** Classes for this column's header and cells, e.g. "text-right" for amounts. */
    className?: string;
  }
}
