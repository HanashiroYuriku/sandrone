"use client";

import { PlusIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ITEM_CATEGORY_LABELS } from "@/features/items/schemas";
import type { Product } from "@/features/kiosk/schemas";
import { useCartQuantity, useCartStore } from "@/features/kiosk/store";
import { cn, formatCurrency } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

/** Stock at or below this shows a "N left" hint. */
const LOW_STOCK = 10;

/** One product as a large touch button. Tapping adds one to the cart. */
export function ProductTile({ product }: { product: Product }) {
  const add = useCartStore((state) => state.add);
  const { t } = useTranslations();
  const inCart = useCartQuantity(product.id);
  const available = product.stock === null ? null : product.stock - inCart;
  const soldOut = available !== null && available <= 0;

  const stockLabel =
    product.stock === 0
      ? t("kiosk.products.soldOut")
      : soldOut
        ? t("kiosk.products.allInCart")
        : available !== null && available <= LOW_STOCK
          ? t("kiosk.products.left", { count: available })
          : null;

  return (
    <button
      type="button"
      onClick={() => add(product)}
      disabled={soldOut}
      aria-label={[
        t("kiosk.products.add", { name: product.name }),
        formatCurrency(product.price),
        stockLabel,
      ]
        .filter(Boolean)
        .join(", ")}
      className={cn(
        "group relative flex min-h-32 flex-col justify-between gap-3 rounded-xl border bg-card p-4 text-left shadow-xs transition-[transform,background-color,border-color] outline-none select-none",
        "hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        inCart > 0 && "border-primary/40 bg-primary/5",
      )}
    >
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">{t(ITEM_CATEGORY_LABELS[product.category])}</p>
        <p className="leading-snug font-medium text-balance">{product.name}</p>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="space-y-1">
          <p className="text-base font-semibold">{formatCurrency(product.price)}</p>
          {stockLabel ? (
            <p
              className={cn(
                "text-xs",
                soldOut ? "text-muted-foreground" : "text-warning-foreground dark:text-warning",
              )}
            >
              {stockLabel}
            </p>
          ) : null}
        </div>
        {inCart > 0 ? (
          <Badge className="h-7 min-w-7 rounded-full px-2 numeric text-sm" aria-hidden>
            {inCart}
          </Badge>
        ) : (
          <span
            aria-hidden
            className="flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground group-disabled:bg-muted group-disabled:text-muted-foreground"
          >
            <PlusIcon className="size-4" />
          </span>
        )}
      </div>
    </button>
  );
}
