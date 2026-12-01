"use client";

import { PlusIcon } from "lucide-react";

import { PermissionGuard } from "@/components/guards/permission-guard";
import { Button } from "@/components/ui/button";
import { useItemSheet } from "@/features/items/use-item-sheet";
import { useTranslations } from "@/lib/i18n/react";

/** Opens the create sheet. Hidden for users without `items.create`. */
export function NewItemButton() {
  const sheet = useItemSheet();
  const { t } = useTranslations();
  return (
    <PermissionGuard permission="items.create">
      <Button onClick={sheet.openNew}>
        <PlusIcon aria-hidden />
        {t("items.new")}
      </Button>
    </PermissionGuard>
  );
}
