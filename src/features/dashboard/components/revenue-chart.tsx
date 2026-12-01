"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ChartCard } from "@/components/shared/chart-card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCompactCurrency, formatDay } from "@/features/dashboard/format";
import type { DashboardSummary } from "@/features/dashboard/schemas";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

interface RevenueChartProps {
  data: DashboardSummary["daily"] | undefined;
  loading: boolean;
  fetching: boolean;
  className?: string;
}

/**
 * Daily net sales. One series, so no legend: the title names it. Area at 10% opacity
 * under a 2px line; hovering shows a crosshair and the day's figures.
 */
export function RevenueChart({ data = [], loading, fetching, className }: RevenueChartProps) {
  const { t } = useTranslations();
  const chartConfig = {
    revenue: { label: t("dashboard.kpi.revenue"), color: "var(--chart-1)" },
  } satisfies ChartConfig;
  return (
    <ChartCard
      className={className}
      title={t("dashboard.kpi.revenue")}
      description={t("dashboard.revenueChart.description")}
      loading={loading}
      fetching={fetching}
      chart={
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-72 w-full"
          role="img"
          aria-label={t("dashboard.revenueChart.label")}
        >
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value: string) => formatDay(value)}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={72}
              tickFormatter={(value: number) => formatCompactCurrency(value)}
            />
            <ChartTooltip
              cursor={{ strokeWidth: 1 }}
              content={
                <ChartTooltipContent
                  labelFormatter={(_value, payload) => {
                    const day = (payload[0]?.payload as { date?: string } | undefined)?.date;
                    return day
                      ? formatDay(day, { weekday: "short", day: "numeric", month: "long" })
                      : null;
                  }}
                  formatter={(value, _name, item) => {
                    const orders = (item.payload as { orders?: number } | undefined)?.orders ?? 0;
                    return (
                      <div className="grid w-full gap-1">
                        <div className="flex items-center justify-between gap-6">
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <span
                              aria-hidden
                              className="size-2.5 rounded-[2px] bg-(--color-revenue)"
                            />
                            {t("dashboard.kpi.revenue")}
                          </span>
                          <span className="numeric font-medium text-foreground">
                            {formatCurrency(Number(value))}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="pl-4 text-muted-foreground">
                            {t("dashboard.kpi.orders")}
                          </span>
                          <span className="numeric font-medium text-foreground">
                            {formatNumber(orders)}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
              }
            />
            <Area
              dataKey="revenue"
              type="monotone"
              stroke="var(--color-revenue)"
              strokeWidth={2}
              fill="var(--color-revenue)"
              fillOpacity={0.1}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--background)" }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      }
      table={
        <Table aria-label={t("dashboard.revenueChart.table")}>
          <TableHeader>
            <TableRow>
              <TableHead>{t("dashboard.columns.date")}</TableHead>
              <TableHead className="text-right">{t("dashboard.kpi.orders")}</TableHead>
              <TableHead className="text-right">{t("dashboard.kpi.revenue")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.toReversed().map((day) => (
              <TableRow key={day.date}>
                <TableCell>{formatDay(day.date, { dateStyle: "medium" })}</TableCell>
                <TableCell className="text-right numeric">{formatNumber(day.orders)}</TableCell>
                <TableCell className="text-right numeric">{formatCurrency(day.revenue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
    />
  );
}
