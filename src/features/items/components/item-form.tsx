"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormInputField, FormNumberField, FormSelectField } from "@/components/form/form-fields";
import { FormRootError } from "@/components/form/form-root-error";
import { FieldGroup } from "@/components/ui/field";
import {
  ITEM_CATEGORIES,
  ITEM_CATEGORY_LABELS,
  ITEM_STATUSES,
  ITEM_STATUS_LABELS,
  itemFormSchema,
  type ItemFormInput,
  type ItemFormValues,
} from "@/features/items/schemas";
import { applyServerErrors } from "@/lib/form";
import { useTranslations } from "@/lib/i18n/react";

const FIELDS = ["sku", "name", "category", "status", "price", "stock"] as const;

const EMPTY_ITEM: ItemFormInput = {
  sku: "",
  name: "",
  category: "food",
  status: "draft",
  // Empty until the user types a number; the schema reports it if left empty.
  price: null,
  stock: 0,
};

interface ItemFormProps {
  /** The form element's id, so a submit button outside it (e.g. a sheet footer) can use `form=`. */
  id: string;
  defaultValues?: ItemFormInput;
  /** Resolve on success; reject with the API error to show it on the fields. */
  onSubmit: (values: ItemFormValues) => Promise<unknown>;
  disabled?: boolean;
}

/**
 * Create/edit form for an item. Client rules come from `itemFormSchema`; rules only the
 * server can check (a duplicate SKU) come back as field errors via `applyServerErrors`.
 */
export function ItemForm({ id, defaultValues = EMPTY_ITEM, onSubmit, disabled }: ItemFormProps) {
  const { t } = useTranslations();
  const categoryOptions = ITEM_CATEGORIES.map((value) => ({
    value,
    label: t(ITEM_CATEGORY_LABELS[value]),
  }));
  const statusOptions = ITEM_STATUSES.map((value) => ({
    value,
    label: t(ITEM_STATUS_LABELS[value]),
  }));
  const form = useForm<ItemFormInput, unknown, ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues,
  });

  async function submit(values: ItemFormValues) {
    try {
      await onSubmit(values);
    } catch (error) {
      applyServerErrors(error, form.setError, { fields: FIELDS });
    }
  }

  return (
    <form id={id} noValidate onSubmit={form.handleSubmit(submit)} aria-busy={disabled}>
      <FieldGroup>
        <FormRootError errors={form.formState.errors} />
        <FormInputField
          control={form.control}
          name="name"
          label={t("items.fields.name")}
          disabled={disabled}
          inputProps={{ autoComplete: "off", autoFocus: true }}
        />
        <FormInputField
          control={form.control}
          name="sku"
          label={t("items.fields.sku")}
          description={t("items.form.skuHint")}
          disabled={disabled}
          inputProps={{ autoComplete: "off", spellCheck: false, autoCapitalize: "characters" }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormSelectField
            control={form.control}
            name="category"
            label={t("items.fields.category")}
            options={categoryOptions}
            disabled={disabled}
          />
          <FormSelectField
            control={form.control}
            name="status"
            label={t("items.fields.status")}
            options={statusOptions}
            disabled={disabled}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormNumberField
            control={form.control}
            name="price"
            label={t("items.form.priceLabel")}
            disabled={disabled}
            inputProps={{ min: 0, step: 500 }}
          />
          <FormNumberField
            control={form.control}
            name="stock"
            label={t("items.fields.stock")}
            description={t("items.form.stockHint")}
            disabled={disabled}
            inputProps={{ min: 0, step: 1, inputMode: "numeric" }}
          />
        </div>
      </FieldGroup>
    </form>
  );
}
