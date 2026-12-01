"use client";

import { CircleCheckIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PAYMENT_METHOD_LABELS, type Order } from "@/features/kiosk/schemas";
import { formatCurrency, formatDateTime } from "@/lib/utils";

interface ReceiptDialogProps {
  /** The completed order; the dialog is open while it is set. */
  order: Order | undefined;
  onClose: () => void;
}

/** Shown once the server confirms the sale: amount, receipt number and payment method. */
export function ReceiptDialog({ order, onClose }: ReceiptDialogProps) {
  return (
    <Dialog open={order !== undefined} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="sm:max-w-sm">
        {order ? (
          <>
            <DialogHeader className="items-center text-center">
              <CircleCheckIcon aria-hidden className="mb-2 size-12 text-success" />
              <DialogTitle className="text-xl">Paid {formatCurrency(order.total)}</DialogTitle>
              <DialogDescription>
                Order {order.number} · {PAYMENT_METHOD_LABELS[order.paymentMethod]} ·{" "}
                {formatDateTime(order.createdAt)}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button size="lg" className="touch-target w-full" onClick={onClose} autoFocus>
                Done
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
