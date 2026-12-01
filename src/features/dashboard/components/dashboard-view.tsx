"use client";

import { useQuery } from "@tanstack/react-query";
import { BanknoteIcon, PackageIcon, ReceiptIcon, ShoppingBasketIcon } from "lucide-react";
import { parseAsStringLiteral, useQueryState } from "nuqs";

import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { dashboardQueries } from "@/features/dashboard/api";
import { CategoryChart } from "@/features/dashboard/components/category-chart";
import { RevenueChart } from "@/features/dashboard/components/revenue-chart";
import { formatCompactCurrency } from "@/features/dashboard/format";
import {
  DASHBOARD_RANGES,
  RANGE_DAYS,
  type DashboardMetric,
  type DashboardRange,
} from "@/features/dashboard/schemas";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";

const RANGE_LABELS: Record<DashboardRange, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
};

/** Relative change, or `undefined` when there is nothing to compare with. */
function change(metric: DashboardMetric | undefined): number | undefined {
  if (!metric || metric.previous === 0) return undefined;
  return (metric.value - metric.previous) / metric.previous;
}

/**
 * KPI tiles and charts for one period. The period is the page's only filter: it sits
 * above everything it scopes and lives in `?range=`.
 */
export function DashboardView() {
  const [range, setRange] = useQueryState(
    "range",
    parseAsStringLiteral(DASHBOARD_RANGES).withDefault("30d"),
  );
  const query = useQuery({
    ...dashboardQueries.summary(range),
    meta: { errorMessage: "Couldn't refresh the dashboard" },
  });

  const loading = query.isPending;
  const fetching = query.isFetching;
  const kpis = query.data?.kpis;
  const compareLabel = `vs previous ${RANGE_LABELS[range]}`;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Sales across every till, in the selected period."
        actions={
          <ToggleGroup
            type="single"
            variant="outline"
            value={range}
            onValueChange={(value) => {
              if (value) void setRange(value === "30d" ? null : (value as DashboardRange));
            }}
            aria-label="Period"
          >
            {DASHBOARD_RANGES.map((value) => (
              <ToggleGroupItem key={value} value={value} className="px-3">
                {RANGE_LABELS[value]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />

      {query.isError && !query.data ? (
        <ErrorState
          variant="bordered"
          title="Couldn't load the dashboard"
          error={query.error}
          onRetry={() => void query.refetch()}
          retrying={fetching}
        />
      ) : (
        <>
          <section
            aria-label={`Key figures, last ${RANGE_LABELS[range]}`}
            className={cn(
              "grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-4",
              fetching && !loading && "opacity-60",
            )}
          >
            <StatCard
              label="Revenue"
              icon={BanknoteIcon}
              loading={loading}
              value={kpis ? formatCompactCurrency(kpis.revenue.value) : null}
              change={change(kpis?.revenue)}
              changeLabel={compareLabel}
            />
            <StatCard
              label="Orders"
              icon={ReceiptIcon}
              loading={loading}
              value={kpis ? formatNumber(kpis.orders.value) : null}
              change={change(kpis?.orders)}
              changeLabel={compareLabel}
            />
            <StatCard
              label="Average order"
              icon={ShoppingBasketIcon}
              loading={loading}
              value={kpis ? formatCurrency(kpis.averageOrderValue.value) : null}
              change={change(kpis?.averageOrderValue)}
              changeLabel={compareLabel}
            />
            <StatCard
              label="Items sold"
              icon={PackageIcon}
              loading={loading}
              value={kpis ? formatNumber(kpis.itemsSold.value) : null}
              change={change(kpis?.itemsSold)}
              changeLabel={compareLabel}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-7">
            <RevenueChart
              className="lg:col-span-4"
              data={query.data?.daily}
              loading={loading}
              fetching={fetching}
            />
            <CategoryChart
              className="lg:col-span-3"
              data={query.data?.salesByCategory}
              loading={loading}
              fetching={fetching}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Last {RANGE_DAYS[range]} days including today. Revenue is net of tax.
          </p>
        </>
      )}
    </>
  );
}
