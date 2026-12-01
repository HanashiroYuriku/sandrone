import type { ReactNode } from "react";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon, type LucideIcon } from "lucide-react";

import { Card, CardAction, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatNumber } from "@/lib/utils";

interface StatCardProps {
  label: ReactNode;
  /** Already formatted, e.g. `formatCurrency(revenue)`. */
  value: ReactNode;
  icon?: LucideIcon;
  /** Relative change as a fraction: `0.124` renders "+12,4%". */
  change?: number;
  /** What the change compares against, e.g. "vs last month". */
  changeLabel?: ReactNode;
  /**
   * Whether a rise is good news. Revenue: `"up"` (default). Refunds or churn: `"down"`.
   * Decides the color only; the arrow always shows the actual direction.
   */
  positiveDirection?: "up" | "down";
  /** Extra line under the value, when there is no change to show. */
  description?: ReactNode;
  loading?: boolean;
  className?: string;
}

function formatChange(change: number): string {
  return formatNumber(change, {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  });
}

/** A KPI tile: label, big number and an optional trend versus a previous period. */
export function StatCard({
  label,
  value,
  icon: Icon,
  change,
  changeLabel,
  positiveDirection = "up",
  description,
  loading = false,
  className,
}: StatCardProps) {
  const direction = change === undefined || change === 0 ? "flat" : change > 0 ? "up" : "down";
  const TrendIcon =
    direction === "up" ? ArrowUpRightIcon : direction === "down" ? ArrowDownRightIcon : MinusIcon;
  const tone =
    direction === "flat"
      ? "text-muted-foreground"
      : direction === positiveDirection
        ? "text-success"
        : "text-destructive";

  return (
    <Card className={cn("gap-3", className)} aria-busy={loading || undefined}>
      <CardHeader>
        <CardDescription className="font-medium">{label}</CardDescription>
        {Icon ? (
          <CardAction>
            <Icon aria-hidden className="size-4 text-muted-foreground" />
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-1">
        {loading ? (
          <>
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-24" />
          </>
        ) : (
          <>
            <div className="numeric text-2xl font-semibold tracking-tight">{value}</div>
            {change !== undefined ? (
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                <span className={cn("inline-flex items-center gap-0.5 font-medium", tone)}>
                  <TrendIcon aria-hidden className="size-3.5" />
                  <span className="numeric">{formatChange(change)}</span>
                </span>
                {changeLabel ? <span>{changeLabel}</span> : null}
              </p>
            ) : description ? (
              <p className="text-xs text-muted-foreground">{description}</p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
