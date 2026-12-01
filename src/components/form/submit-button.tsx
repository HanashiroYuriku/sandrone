"use client";

import type { ComponentProps, ReactNode } from "react";
import { LoaderCircleIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

interface SubmitButtonProps extends Omit<ComponentProps<typeof Button>, "type"> {
  /** True while the request runs: disables the button and shows a spinner. */
  pending?: boolean;
  /** Label while pending, e.g. "Saving…". Defaults to the normal label. */
  pendingLabel?: ReactNode;
}

/** A form's submit button. Disabled while pending, so a double click can't submit twice. */
export function SubmitButton({
  pending = false,
  pendingLabel,
  disabled,
  children,
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
