import { Suspense } from "react";
import type { Metadata } from "next";

import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { AccessDenied } from "@/components/guards/access-denied";
import { PermissionGuard } from "@/components/guards/permission-guard";
import { ItemSheet } from "@/features/items/components/item-sheet";
import { ItemsPageHeader } from "@/features/items/components/items-page-header";
import { ItemsTable } from "@/features/items/components/items-table";

export const metadata: Metadata = {
  title: "Items",
};

export default function ItemsPage() {
  return (
    <PermissionGuard permission="items.read" fallback={<AccessDenied />}>
      {/* Everything below reads the URL (table state, open sheet); Suspense lets static pages prerender. */}
      <Suspense fallback={<DataTableSkeleton columnCount={7} />}>
        <ItemsPageHeader />
        <ItemsTable />
        <ItemSheet />
      </Suspense>
    </PermissionGuard>
  );
}
