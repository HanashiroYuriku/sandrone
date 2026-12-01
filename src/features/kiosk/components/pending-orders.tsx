"use client";

import { useState } from "react";
import { CloudOffIcon, RefreshCwIcon, TriangleExclamationPointIcon } from "lucide-react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOrderQueueSync } from "@/features/kiosk/hooks";
import { useOrderQueueStore, type QueuedOrder } from "@/features/kiosk/offline-queue";
import { PAYMENT_METHOD_LABELS } from "@/features/kiosk/schemas";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

/**
 * Status of the offline queue above the cart: how many sales wait to be sent, a manual
 * "Sync now", and the list of waiting and refused orders. Hidden while the queue is empty.
 * Also runs the background sync.
 */
export function PendingOrders() {
  const { syncNow } = useOrderQueueSync();
  const online = useOnlineStatus();
  const orders = useOrderQueueStore((state) => state.orders);
  const hydrated = useOrderQueueStore((state) => state.hydrated);
  const [open, setOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const { t } = useTranslations();

  if (!hydrated || orders.length === 0) return null;

  const failed = orders.filter((order) => order.status === "failed").length;
  const pending = orders.length - failed;

  async function sync() {
    setSyncing(true);
    try {
      await syncNow();
    } finally {
      setSyncing(false);
    }
  }

  return (
    <>
      <div
        role="status"
        className={cn(
          "mx-4 mt-3 flex items-center gap-3 rounded-lg border px-3 py-2 text-sm",
          failed > 0 ? "border-destructive/40 bg-destructive/5" : "bg-background",
        )}
      >
        {failed > 0 ? (
          <TriangleExclamationPointIcon aria-hidden className="size-4 shrink-0 text-destructive" />
        ) : (
          <CloudOffIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        )}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-w-0 flex-1 text-left underline-offset-4 hover:underline"
        >
          {pending > 0 ? t("kiosk.queue.waiting", { count: pending }) : null}
          {pending > 0 && failed > 0 ? " · " : null}
          {failed > 0 ? t("kiosk.queue.refused", { count: failed }) : null}
        </button>
        {pending > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void sync()}
            disabled={!online || syncing}
            title={online ? undefined : t("connection.none")}
          >
            <RefreshCwIcon aria-hidden className={syncing ? "animate-spin" : undefined} />
            {t("kiosk.queue.syncNow")}
          </Button>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("kiosk.queue.title")}</DialogTitle>
            <DialogDescription>{t("kiosk.queue.description")}</DialogDescription>
          </DialogHeader>
          <ul className="max-h-80 divide-y overflow-y-auto" aria-label={t("kiosk.queue.list")}>
            {orders.map((order) => (
              <QueuedOrderRow key={order.id} order={order} />
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}

function QueuedOrderRow({ order }: { order: QueuedOrder }) {
  const remove = useOrderQueueStore((state) => state.remove);
  const { t } = useTranslations();

  return (
    <li className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-medium">
          {formatCurrency(order.totals.total)}
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            {t("kiosk.cart.itemCount", { count: order.totals.itemCount })} ·{" "}
            {t(PAYMENT_METHOD_LABELS[order.payload.paymentMethod])}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">{formatDateTime(order.queuedAt)}</p>
        {order.status === "failed" ? (
          <p className="text-sm text-destructive">
            {t("kiosk.queue.refusedReason", { reason: order.error ?? "" })}
          </p>
        ) : order.attempts > 0 ? (
          <p className="text-xs text-muted-foreground">
            {t("kiosk.queue.attempts", { count: order.attempts, reason: order.error ?? "" })}
          </p>
        ) : null}
      </div>
      {order.status === "failed" ? (
        <ConfirmDialog
          title={t("kiosk.queue.discardTitle")}
          description={t("kiosk.queue.discardDescription")}
          confirmLabel={t("kiosk.queue.discard")}
          destructive
          onConfirm={() => remove(order.id)}
        >
          <Button variant="ghost" size="sm">
            {t("kiosk.queue.discard")}
          </Button>
        </ConfirmDialog>
      ) : (
        <span className="text-xs text-muted-foreground">{t("kiosk.queue.waitingStatus")}</span>
      )}
    </li>
  );
}
