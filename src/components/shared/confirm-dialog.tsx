"use client";

import { useState, type ReactNode } from "react";
import { LoaderCircleIcon } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useTranslations } from "@/lib/i18n/react";

interface ConfirmDialogProps {
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button, for deleting or other changes that can't be undone. */
  destructive?: boolean;
  /**
   * Runs on confirm. Return a promise (e.g. `mutation.mutateAsync(id)`) to keep the
   * dialog open with a spinner until it settles: it closes on success and stays open on
   * failure, so the user can retry. Show the error with the mutation's `meta.errorMessage`.
   */
  onConfirm: () => unknown;
  /** Optional trigger, rendered with `asChild` (pass one element, e.g. a Button). */
  children?: ReactNode;
  /** Controlled mode: pass both, e.g. to open the dialog from a table row menu. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  children,
  open: controlledOpen,
  onOpenChange,
}: ConfirmDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const { t } = useTranslations();
  const open = controlledOpen ?? uncontrolledOpen;

  function setOpen(next: boolean) {
    // Escape and outside clicks can't close the dialog while the action runs.
    if (pending && !next) return;
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  async function handleConfirm(event: React.MouseEvent) {
    // AlertDialogAction closes the dialog on click; keep it open until the action settles.
    event.preventDefault();
    setPending(true);
    try {
      await onConfirm();
      setPending(false);
      if (controlledOpen === undefined) setUncontrolledOpen(false);
      onOpenChange?.(false);
    } catch {
      // The caller reports the error (mutation meta or its own toast); stay open for a retry.
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {children ? <AlertDialogTrigger asChild>{children}</AlertDialogTrigger> : null}
      <AlertDialogContent
        aria-busy={pending || undefined}
        // Without a description, tell Radix not to expect one (avoids its a11y warning).
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>
            {cancelLabel ?? t("common.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={handleConfirm}
          >
            {pending ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : null}
            {confirmLabel ?? t("common.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
