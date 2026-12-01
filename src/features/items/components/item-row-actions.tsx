"use client";

import { useState } from "react";
import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCan } from "@/features/auth/hooks";
import { useDeleteItem } from "@/features/items/hooks";
import type { Item } from "@/features/items/schemas";
import { useItemSheet } from "@/features/items/use-item-sheet";

/** Per-row menu. Only shows the actions the user's permissions allow. */
export function ItemRowActions({ item }: { item: Item }) {
  const sheet = useItemSheet();
  const remove = useDeleteItem();
  const canUpdate = useCan({ permission: "items.update" });
  const canDelete = useCan({ permission: "items.delete" });
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!canUpdate && !canDelete) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="data-[state=open]:bg-muted"
            aria-label={`Actions for ${item.name}`}
          >
            <EllipsisIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          {canUpdate ? (
            <DropdownMenuItem onSelect={() => sheet.openEdit(item.id)}>
              <PencilIcon aria-hidden />
              Edit
            </DropdownMenuItem>
          ) : null}
          {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}
          {canDelete ? (
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
              <Trash2Icon aria-hidden />
              Delete
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${item.name}?`}
        description="The item is removed from the catalog and the kiosk. This can't be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => remove.mutateAsync({ id: item.id, name: item.name })}
      />
    </>
  );
}
