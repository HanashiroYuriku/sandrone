"use client";

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";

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
import { formatCompactCurrency } from "@/features/dashboard/format";
import type { DashboardSummary } from "@/features/dashboard/schemas";
import { ITEM_CATEGORY_LABELS } from "@/features/items/schemas";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

interface CategoryChartProps {
  data: DashboardSummary["salesByCategory"] | undefined;
  loading: boolean;
  fetching: boolean;
  className?: string;
}

/**
 * Net sales per category as ranked horizontal bars. Categories have no order of their own,
 * so every bar takes the same color (one series); length carries the value, and each bar
 * is labelled at its tip.
 */
export function CategoryChart({ data = [], loading, fetching, className }: CategoryChartProps) {
  const { t } = useTranslations();
  const chartConfig = {
    revenue: { label: t("dashboard.kpi.revenue"), color: "var(--chart-1)" },
  } satisfies ChartConfig;
  const total = data.reduce((sum, entry) => sum + entry.revenue, 0);
  const rows = data.map((entry) => ({
    ...entry,
    label: t(ITEM_CATEGORY_LABELS[entry.category]),
    share: total > 0 ? entry.revenue / total : 0,
  }));

  return (
    <ChartCard
      className={className}
      title={t("dashboard.categoryChart.title")}
      description={t("dashboard.categoryChart.description")}
      loading={loading}
      fetching={fetching}
      chart={
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-72 w-full"
          role="img"
          aria-label={t("dashboard.categoryChart.label")}
        >
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 0, right: 80, bottom: 0, left: 0 }}
          >
            <CartesianGrid horizontal={false} />
            <XAxis type="number" hide />
            <YAxis
              dataKey="label"
              type="category"
              tickLine={false}
              axisLine={false}
              width={96}
              tickMargin={4}
            />
            <ChartTooltip
              cursor={{ fill: "var(--muted)", fillOpacity: 0.6, stroke: "none" }}
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value, _name, item) => {
                    const row = item.payload as (typeof rows)[number] | undefined;
                    return (
                      <div className="grid w-full gap-1">
                        <span className="font-medium text-foreground">{row?.label}</span>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-muted-foreground">
                            {t("dashboard.kpi.revenue")}
                          </span>
                          <span className="numeric font-medium text-foreground">
                            {formatCurrency(Number(value))}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-muted-foreground">
                            {t("dashboard.columns.share")}
                          </span>
                          <span className="numeric font-medium text-foreground">
                            {formatNumber(row?.share ?? 0, {
                              style: "percent",
                              maximumFractionDigits: 1,
                            })}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
              }
            />
            <Bar
              dataKey="revenue"
              fill="var(--color-revenue)"
              radius={[0, 4, 4, 0]}
              barSize={20}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="revenue"
                position="right"
                offset={8}
                className="fill-foreground"
                fontSize={12}
                formatter={(value: unknown) => formatCompactCurrency(Number(value))}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      }
      table={
        <Table aria-label={t("dashboard.categoryChart.title")}>
          <TableHeader>
            <TableRow>
              <TableHead>{t("items.fields.category")}</TableHead>
              <TableHead className="text-right">{t("dashboard.kpi.revenue")}</TableHead>
              <TableHead className="text-right">{t("dashboard.columns.share")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.category}>
                <TableCell>{row.label}</TableCell>
                <TableCell className="text-right numeric">{formatCurrency(row.revenue)}</TableCell>
                <TableCell className="text-right numeric">
                  {formatNumber(row.share, { style: "percent", maximumFractionDigits: 1 })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
    />
  );
}
