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
import { useTranslations } from "@/lib/i18n/react";

/** Per-row menu. Only shows the actions the user's permissions allow. */
export function ItemRowActions({ item }: { item: Item }) {
  const sheet = useItemSheet();
  const remove = useDeleteItem();
  const canUpdate = useCan({ permission: "items.update" });
  const canDelete = useCan({ permission: "items.delete" });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { t } = useTranslations();

  if (!canUpdate && !canDelete) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="data-[state=open]:bg-muted"
            aria-label={t("items.actionsFor", { name: item.name })}
          >
            <EllipsisIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          {canUpdate ? (
            <DropdownMenuItem onSelect={() => sheet.openEdit(item.id)}>
              <PencilIcon aria-hidden />
              {t("common.edit")}
            </DropdownMenuItem>
          ) : null}
          {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}
          {canDelete ? (
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
              <Trash2Icon aria-hidden />
              {t("common.delete")}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t("items.delete.oneTitle", { name: item.name })}
        description={t("items.delete.oneDescription")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={() => remove.mutateAsync({ id: item.id, name: item.name })}
      />
    </>
  );
}
