"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  LoaderCircleIcon,
  MinusIcon,
  PlusIcon,
  ShoppingCartIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { kioskQueries } from "@/features/kiosk/api";
import { PendingOrders } from "@/features/kiosk/components/pending-orders";
import { ReceiptDialog } from "@/features/kiosk/components/receipt-dialog";
import { useCheckout, type CheckoutResult } from "@/features/kiosk/hooks";
import { TAX_RATE } from "@/features/kiosk/pricing";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
} from "@/features/kiosk/schemas";
import { useCartStore, useCartTotals, type CartLine } from "@/features/kiosk/store";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

/** The current order: lines with quantity controls, totals, payment method and charge. */
export function CartPanel() {
  const lines = useCartStore((state) => state.lines);
  const clear = useCartStore((state) => state.clear);
  const totals = useCartTotals();
  const checkout = useCheckout();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [receipt, setReceipt] = useState<CheckoutResult>();
  const { t } = useTranslations();

  function charge() {
    // The cart clears at once (optimistic). The receipt shows when the server confirms, or
    // at once when offline (the sale is queued). A refusal restores the cart (useCheckout).
    checkout.mutate({ lines, paymentMethod }, { onSuccess: setReceipt });
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
        <h2 className="text-base font-semibold">
          {t("kiosk.cart.title")}
          {totals.itemCount > 0 ? (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {t("kiosk.cart.itemCount", { count: totals.itemCount })}
            </span>
          ) : null}
        </h2>
        {lines.length > 0 ? (
          <ConfirmDialog
            title={t("kiosk.cart.clearTitle")}
            description={t("kiosk.cart.clearDescription")}
            confirmLabel={t("kiosk.cart.clearConfirm")}
            destructive
            onConfirm={clear}
          >
            <Button variant="ghost" size="sm">
              <XIcon aria-hidden />
              {t("kiosk.cart.clear")}
            </Button>
          </ConfirmDialog>
        ) : null}
      </div>

      <PendingOrders />

      {lines.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={ShoppingCartIcon}
          title={t("kiosk.cart.emptyTitle")}
          description={t("kiosk.cart.emptyDescription")}
        />
      ) : (
        <ul className="min-h-0 flex-1 divide-y overflow-y-auto px-4" aria-label="Order lines">
          {lines.map((line) => (
            <CartLineRow key={line.itemId} line={line} />
          ))}
        </ul>
      )}

      <div className="space-y-4 border-t bg-background/60 p-4">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t("kiosk.cart.subtotal")}</dt>
            <dd className="numeric">{formatCurrency(totals.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              {t("kiosk.cart.tax", { rate: formatNumber(TAX_RATE, { style: "percent" }) })}
            </dt>
            <dd className="numeric">{formatCurrency(totals.tax)}</dd>
          </div>
          {/* A <dl> may only hold term/value groups, so the rule is a border, not a Separator. */}
          <div className="mt-2 flex justify-between border-t pt-2 text-base font-semibold">
            <dt>{t("kiosk.cart.total")}</dt>
            <dd className="numeric">{formatCurrency(totals.total)}</dd>
          </div>
        </dl>

        <ToggleGroup
          type="single"
          variant="outline"
          value={paymentMethod}
          onValueChange={(value) => value && setPaymentMethod(value as PaymentMethod)}
          aria-label={t("kiosk.cart.paymentMethod")}
          className="w-full"
        >
          {PAYMENT_METHODS.map((method) => (
            <ToggleGroupItem key={method} value={method} className="touch-target flex-1">
              {t(PAYMENT_METHOD_LABELS[method])}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {checkout.isPending ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircleIcon aria-hidden className="size-4 animate-spin" />
            {t("kiosk.cart.processing")}
          </p>
        ) : null}

        <Button
          size="lg"
          className="touch-target w-full text-base"
          // One payment at a time; the next order can be built meanwhile.
          disabled={lines.length === 0 || checkout.isPending}
          onClick={charge}
        >
          {t("kiosk.cart.charge", { amount: formatCurrency(totals.total) })}
        </Button>
      </div>

      <ReceiptDialog result={receipt} onClose={() => setReceipt(undefined)} />
    </>
  );
}

function CartLineRow({ line }: { line: CartLine }) {
  const { t } = useTranslations();
  const products = useQuery(kioskQueries.products()).data;
  const add = useCartStore((state) => state.add);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);

  // Check against fresh stock, not the stock when the line was added.
  const product = products?.find((candidate) => candidate.id === line.itemId);
  const stock = product ? product.stock : line.maxQuantity;
  const atLimit = stock !== null && line.quantity >= stock;

  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{line.name}</p>
        <p className="numeric text-sm text-muted-foreground">
          {formatCurrency(line.price)} × {formatNumber(line.quantity)}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          className="touch-target"
          onClick={() => decrement(line.itemId)}
          aria-label={
            line.quantity === 1
              ? t("kiosk.cart.remove", { name: line.name })
              : t("kiosk.cart.decrease", { name: line.name })
          }
        >
          {line.quantity === 1 ? <Trash2Icon aria-hidden /> : <MinusIcon aria-hidden />}
        </Button>
        <span className="w-8 text-center numeric font-medium" aria-live="polite">
          {line.quantity}
        </span>
        <Button
          variant="outline"
          size="icon"
          className="touch-target"
          disabled={atLimit}
          onClick={() => (product ? add(product) : increment(line.itemId))}
          aria-label={t("kiosk.cart.increase", { name: line.name })}
        >
          <PlusIcon aria-hidden />
        </Button>
      </div>
      <p className="w-24 text-right numeric font-medium">
        {formatCurrency(line.price * line.quantity)}
      </p>
    </li>
  );
}
