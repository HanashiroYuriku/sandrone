"use client";

import { PlusIcon } from "lucide-react";

import { PermissionGuard } from "@/components/guards/permission-guard";
import { Button } from "@/components/ui/button";
import { useItemSheet } from "@/features/items/use-item-sheet";

/** Opens the create sheet. Hidden for users without `items.create`. */
export function NewItemButton() {
  const sheet = useItemSheet();
  return (
    <PermissionGuard permission="items.create">
      <Button onClick={sheet.openNew}>
        <PlusIcon aria-hidden />
        New item
      </Button>
    </PermissionGuard>
  );
}
