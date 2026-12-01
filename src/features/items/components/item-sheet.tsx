"use client";

import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import { SubmitButton } from "@/components/form/submit-button";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useCan } from "@/features/auth/hooks";
import { itemQueries } from "@/features/items/api";
import { ItemForm } from "@/features/items/components/item-form";
import { useCreateItem, useUpdateItem } from "@/features/items/hooks";
import type { Item, ItemFormInput } from "@/features/items/schemas";
import { useItemSheet } from "@/features/items/use-item-sheet";
import { useTranslations } from "@/lib/i18n/react";

const FORM_ID = "item-form";

function toFormValues(item: Item): ItemFormInput {
  const { sku, name, category, status, price, stock } = item;
  return { sku, name, category, status, price, stock };
}

/** Create and edit form in a side sheet. Opens from `?item=new` or `?item=<id>`. */
export function ItemSheet() {
  const sheet = useItemSheet();
  const canCreate = useCan({ permission: "items.create" });
  const canUpdate = useCan({ permission: "items.update" });
  const { t } = useTranslations();
  const allowed = sheet.isNew ? canCreate : canUpdate;

  return (
    <Sheet open={sheet.open && allowed} onOpenChange={(open) => (open ? null : sheet.close())}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>
            {sheet.isNew ? t("items.sheet.newTitle") : t("items.sheet.editTitle")}
          </SheetTitle>
          <SheetDescription>
            {sheet.isNew ? t("items.sheet.newDescription") : t("items.sheet.editDescription")}
          </SheetDescription>
        </SheetHeader>
        {sheet.isNew ? (
          <CreateItemBody onDone={sheet.close} />
        ) : sheet.editId ? (
          <EditItemBody key={sheet.editId} id={sheet.editId} onDone={sheet.close} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function CreateItemBody({ onDone }: { onDone: () => void }) {
  const create = useCreateItem();
  const { t } = useTranslations();
  return (
    <SheetBody
      pending={create.isPending}
      submitLabel={t("items.sheet.create")}
      form={
        <ItemForm
          id={FORM_ID}
          disabled={create.isPending}
          onSubmit={async (values) => {
            await create.mutateAsync(values);
            onDone();
          }}
        />
      }
    />
  );
}

function EditItemBody({ id, onDone }: { id: string; onDone: () => void }) {
  const query = useQuery(itemQueries.detail(id));
  const update = useUpdateItem();
  const { t } = useTranslations();

  if (query.isPending) {
    return (
      <div className="flex-1 space-y-6 p-4" role="status" aria-label={t("items.sheet.loading")}>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        className="flex-1"
        title={t("items.sheet.loadFailed")}
        error={query.error}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  return (
    <SheetBody
      pending={update.isPending}
      submitLabel={t("items.sheet.save")}
      form={
        <ItemForm
          // Re-create the form when the item changes elsewhere, so it never shows stale values.
          key={query.data.updatedAt}
          id={FORM_ID}
          defaultValues={toFormValues(query.data)}
          disabled={update.isPending}
          onSubmit={async (values) => {
            await update.mutateAsync({ id, values });
            onDone();
          }}
        />
      }
    />
  );
}

function SheetBody({
  form,
  pending,
  submitLabel,
}: {
  form: ReactNode;
  pending: boolean;
  submitLabel: string;
}) {
  const { t } = useTranslations();
  return (
    <>
      <div className="flex-1 overflow-y-auto p-4">{form}</div>
      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <SheetClose asChild>
          <Button variant="outline" disabled={pending}>
            {t("common.cancel")}
          </Button>
        </SheetClose>
        <SubmitButton form={FORM_ID} pending={pending} pendingLabel={t("common.saving")}>
          {submitLabel}
        </SubmitButton>
      </SheetFooter>
    </>
  );
}
