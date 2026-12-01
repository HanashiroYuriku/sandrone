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
import { cn, formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";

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
          {pending > 0
            ? `${formatNumber(pending)} ${pending === 1 ? "order" : "orders"} waiting to sync`
            : null}
          {pending > 0 && failed > 0 ? " · " : null}
          {failed > 0 ? `${formatNumber(failed)} refused` : null}
        </button>
        {pending > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void sync()}
            disabled={!online || syncing}
            title={online ? undefined : "No connection"}
          >
            <RefreshCwIcon aria-hidden className={syncing ? "animate-spin" : undefined} />
            Sync now
          </Button>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Orders taken offline</DialogTitle>
            <DialogDescription>
              Waiting orders are sent automatically. Refused orders were rejected by the server;
              settle them with the customer, then discard them here.
            </DialogDescription>
          </DialogHeader>
          <ul className="max-h-80 divide-y overflow-y-auto" aria-label="Offline orders">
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

  return (
    <li className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-medium">
          {formatCurrency(order.totals.total)}
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            {formatNumber(order.totals.itemCount)} items ·{" "}
            {PAYMENT_METHOD_LABELS[order.payload.paymentMethod]}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">{formatDateTime(order.queuedAt)}</p>
        {order.status === "failed" ? (
          <p className="text-sm text-destructive">Refused: {order.error}</p>
        ) : order.attempts > 0 ? (
          <p className="text-xs text-muted-foreground">
            Tried {formatNumber(order.attempts)}× · {order.error}
          </p>
        ) : null}
      </div>
      {order.status === "failed" ? (
        <ConfirmDialog
          title="Discard this order?"
          description="It was refused by the server and won't be sent. This can't be undone."
          confirmLabel="Discard"
          destructive
          onConfirm={() => remove(order.id)}
        >
          <Button variant="ghost" size="sm">
            Discard
          </Button>
        </ConfirmDialog>
      ) : (
        <span className="text-xs text-muted-foreground">Waiting</span>
      )}
    </li>
  );
}
