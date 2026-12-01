"use client";

import { CircleCheckIcon, CloudOffIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CheckoutResult } from "@/features/kiosk/hooks";
import { PAYMENT_METHOD_LABELS } from "@/features/kiosk/schemas";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

interface ReceiptDialogProps {
  /** The finished checkout; the dialog is open while it is set. */
  result: CheckoutResult | undefined;
  onClose: () => void;
}

/**
 * After a sale: the server's receipt, or, when the kiosk is offline, confirmation that
 * the sale was saved and will be sent automatically.
 */
export function ReceiptDialog({ result, onClose }: ReceiptDialogProps) {
  const { t } = useTranslations();
  return (
    <Dialog open={result !== undefined} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="sm:max-w-sm">
        {result?.status === "sent" ? (
          <DialogHeader className="items-center text-center">
            <CircleCheckIcon aria-hidden className="mb-2 size-12 text-success" />
            <DialogTitle className="text-xl">
              {t("kiosk.receipt.paid", { amount: formatCurrency(result.order.total) })}
            </DialogTitle>
            <DialogDescription>
              {t("kiosk.receipt.order", { number: result.order.number })} ·{" "}
              {t(PAYMENT_METHOD_LABELS[result.order.paymentMethod])} ·{" "}
              {formatDateTime(result.order.createdAt)}
            </DialogDescription>
          </DialogHeader>
        ) : result?.status === "queued" ? (
          <DialogHeader className="items-center text-center">
            <CloudOffIcon aria-hidden className="mb-2 size-12 text-muted-foreground" />
            <DialogTitle className="text-xl">
              {t("kiosk.receipt.savedOffline", {
                amount: formatCurrency(result.order.totals.total),
              })}
            </DialogTitle>
            <DialogDescription>
              {t(PAYMENT_METHOD_LABELS[result.order.payload.paymentMethod])} ·{" "}
              {formatDateTime(result.order.queuedAt)}. {t("kiosk.receipt.offlineHint")}
            </DialogDescription>
          </DialogHeader>
        ) : null}
        {result ? (
          <DialogFooter>
            <Button size="lg" className="touch-target w-full" onClick={onClose} autoFocus>
              {t("common.done")}
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
