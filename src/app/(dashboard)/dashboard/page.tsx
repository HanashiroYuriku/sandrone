import type { Metadata } from "next";
import { ChartColumnIcon } from "lucide-react";

import { AccessDenied } from "@/components/guards/access-denied";
import { PermissionGuard } from "@/components/guards/permission-guard";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <PermissionGuard permission="dashboard.read" fallback={<AccessDenied />}>
      <PageHeader title="Dashboard" description="Key figures for your business at a glance." />
      <EmptyState
        variant="bordered"
        icon={ChartColumnIcon}
        title="No metrics yet"
        description="KPI cards and charts show up here once data is available."
      />
    </PermissionGuard>
  );
}
