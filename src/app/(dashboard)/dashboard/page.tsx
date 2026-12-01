import { Suspense } from "react";
import type { Metadata } from "next";

import { AccessDenied } from "@/components/guards/access-denied";
import { PermissionGuard } from "@/components/guards/permission-guard";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <PermissionGuard permission="dashboard.read" fallback={<AccessDenied />}>
      {/* The view reads `?range=`; Suspense lets the static page prerender. */}
      <Suspense>
        <DashboardView />
      </Suspense>
    </PermissionGuard>
  );
}
