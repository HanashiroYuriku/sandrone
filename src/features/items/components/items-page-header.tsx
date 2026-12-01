"use client";

import { PageHeader } from "@/components/shared/page-header";
import { NewItemButton } from "@/features/items/components/new-item-button";
import { useTranslations } from "@/lib/i18n/react";

export function ItemsPageHeader() {
  const { t } = useTranslations();
  return (
    <PageHeader
      title={t("items.title")}
      description={t("items.description")}
      actions={<NewItemButton />}
    />
  );
}
