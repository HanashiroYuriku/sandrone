"use client";

import { useState, type ReactNode } from "react";
import { ChartColumnIcon, TableIcon } from "lucide-react";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

interface ChartCardProps {
  title: ReactNode;
  description?: ReactNode;
  /** The chart. */
  chart: ReactNode;
  /**
   * The same data as a table. Every chart has one: values stay readable without hover,
   * for screen readers, and for anyone who wants exact numbers.
   */
  table: ReactNode;
  /** First load: a skeleton the size of the chart. */
  loading?: boolean;
  /** Refetch: the previous chart stays, dimmed, so the layout doesn't jump. */
  fetching?: boolean;
  /** Height of the chart area (Tailwind class), shared by the skeleton. */
  heightClassName?: string;
  className?: string;
}

/** A card with a chart and a "Chart / Table" switch. */
export function ChartCard({
  title,
  description,
  chart,
  table,
  loading = false,
  fetching = false,
  heightClassName = "h-72",
  className,
}: ChartCardProps) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const { t } = useTranslations();

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        <CardAction>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={view}
            onValueChange={(value) => value && setView(value as "chart" | "table")}
            aria-label={t("chart.showAs")}
          >
            <ToggleGroupItem value="chart" aria-label={t("chart.chart")}>
              <ChartColumnIcon aria-hidden />
            </ToggleGroupItem>
            <ToggleGroupItem value="table" aria-label={t("chart.table")}>
              <TableIcon aria-hidden />
            </ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent
        className={cn("transition-opacity", fetching && !loading && "opacity-60")}
        aria-busy={loading || fetching || undefined}
      >
        {loading ? (
          <Skeleton className={cn("w-full", heightClassName)} />
        ) : view === "chart" ? (
          chart
        ) : (
          <div className={cn("overflow-y-auto", heightClassName)}>{table}</div>
        )}
      </CardContent>
    </Card>
  );
}
