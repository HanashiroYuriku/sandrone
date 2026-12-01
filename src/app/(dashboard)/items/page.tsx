import { Suspense } from "react";
import type { Metadata } from "next";

import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { AccessDenied } from "@/components/guards/access-denied";
import { PermissionGuard } from "@/components/guards/permission-guard";
import { PageHeader } from "@/components/shared/page-header";
import { ItemsTable } from "@/features/items/components/items-table";

export const metadata: Metadata = {
  title: "Items",
};

export default function ItemsPage() {
  return (
    <PermissionGuard permission="items.read" fallback={<AccessDenied />}>
      <PageHeader title="Items" description="Manage the products and services you sell." />
      {/* The table reads its state from the URL; Suspense lets static pages prerender. */}
      <Suspense fallback={<DataTableSkeleton columnCount={7} />}>
        <ItemsTable />
      </Suspense>
    </PermissionGuard>
  );
}
