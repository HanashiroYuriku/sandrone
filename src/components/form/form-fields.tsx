"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import {
  Controller,
  type Control,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useTranslations } from "@/lib/i18n/react";
import { translateMessage } from "@/lib/i18n/translate";

/**
 * Field wrappers for React Hook Form: label, control, description and error message in
 * one line each. Every wrapper takes `control` and a type-checked `name`:
 *
 *   <FormInputField control={form.control} name="name" label="Name" />
 *
 * For a control not covered here, use `FormField` with a render function.
 */

interface BaseFieldProps<T extends FieldValues, N extends FieldPath<T>> {
  control: Control<T>;
  name: N;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

interface FormFieldProps<T extends FieldValues, N extends FieldPath<T>> extends BaseFieldProps<
  T,
  N
> {
  orientation?: "vertical" | "horizontal";
  /** Shown at the end of the label row, e.g. a "Forgot password?" link. Vertical only. */
  labelAction?: ReactNode;
  children: (props: {
    id: string;
    field: ControllerRenderProps<T, N>;
    fieldState: ControllerFieldState;
    /** Spread onto the control: `aria-invalid`, `aria-describedby` and `disabled`. */
    controlProps: { "aria-invalid": boolean; "aria-describedby"?: string; disabled?: boolean };
  }) => ReactNode;
}

/** The generic wrapper the others build on. */
export function FormField<T extends FieldValues, N extends FieldPath<T>>({
  control,
  name,
  label,
  description,
  disabled,
  className,
  orientation = "vertical",
  labelAction,
  children,
}: FormFieldProps<T, N>) {
  const id = useId();
  const { t } = useTranslations();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  return (
    <Controller
      control={control}
      name={name}
      // `disabled` goes on the control, not the Controller: React Hook Form drops disabled
      // fields from the submitted values, and a form disabled while saving must still send them.
      render={({ field, fieldState }) => {
        const describedBy =
          [description ? descriptionId : null, fieldState.invalid ? errorId : null]
            .filter(Boolean)
            .join(" ") || undefined;
        const rendered = children({
          id,
          field,
          fieldState,
          controlProps: {
            "aria-invalid": fieldState.invalid,
            "aria-describedby": describedBy,
            disabled,
          },
        });
        const messages = (
          <>
            {description ? (
              <FieldDescription id={descriptionId}>{description}</FieldDescription>
            ) : null}
            {fieldState.invalid ? (
              <FieldError
                id={errorId}
                // Schema messages are i18n keys; server messages are shown as they come.
                errors={[{ message: translateMessage(t, fieldState.error?.message) }]}
              />
            ) : null}
          </>
        );

        if (orientation === "horizontal") {
          return (
            <Field orientation="horizontal" data-invalid={fieldState.invalid} className={className}>
              {rendered}
              <FieldContent>
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {messages}
              </FieldContent>
            </Field>
          );
        }

        return (
          <Field data-invalid={fieldState.invalid} className={className}>
            {labelAction ? (
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {labelAction}
              </div>
            ) : (
              <FieldLabel htmlFor={id}>{label}</FieldLabel>
            )}
            {rendered}
            {messages}
          </Field>
        );
      }}
    />
  );
}

type InputProps = Omit<
  ComponentProps<typeof Input>,
  "id" | "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "disabled" | "className"
>;

/** Text-like inputs (text, email, password, search, tel, url, date). */
export function FormInputField<T extends FieldValues, N extends FieldPath<T>>({
  inputProps,
  ...props
}: BaseFieldProps<T, N> & { inputProps?: InputProps }) {
  return (
    <FormField {...props}>
      {({ id, field, controlProps }) => (
        <Input
          {...inputProps}
          {...controlProps}
          id={id}
          name={field.name}
          ref={field.ref}
          value={(field.value as string | null | undefined) ?? ""}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    </FormField>
  );
}

/**
 * Numeric input. The form value is a `number`, or `null` while the input is empty, so the
 * Zod schema decides whether empty is allowed: `z.number()` vs `z.number().nullable()`.
 */
export function FormNumberField<T extends FieldValues, N extends FieldPath<T>>({
  inputProps,
  ...props
}: BaseFieldProps<T, N> & { inputProps?: Omit<InputProps, "type"> }) {
  return (
    <FormField {...props}>
      {({ id, field, controlProps }) => (
        <Input
          inputMode="decimal"
          {...inputProps}
          {...controlProps}
          id={id}
          type="number"
          name={field.name}
          ref={field.ref}
          className="numeric"
          value={(field.value as number | null | undefined) ?? ""}
          onChange={(event) => {
            const { value, valueAsNumber } = event.target;
            field.onChange(value === "" || Number.isNaN(valueAsNumber) ? null : valueAsNumber);
          }}
          onBlur={field.onBlur}
        />
      )}
    </FormField>
  );
}

type TextareaProps = Omit<
  ComponentProps<typeof Textarea>,
  "id" | "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "disabled" | "className"
>;

export function FormTextareaField<T extends FieldValues, N extends FieldPath<T>>({
  textareaProps,
  ...props
}: BaseFieldProps<T, N> & { textareaProps?: TextareaProps }) {
  return (
    <FormField {...props}>
      {({ id, field, controlProps }) => (
        <Textarea
          {...textareaProps}
          {...controlProps}
          id={id}
          name={field.name}
          ref={field.ref}
          value={(field.value as string | null | undefined) ?? ""}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    </FormField>
  );
}

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export function FormSelectField<T extends FieldValues, N extends FieldPath<T>>({
  options,
  placeholder,
  ...props
}: BaseFieldProps<T, N> & { options: readonly SelectOption[]; placeholder?: string }) {
  const { t } = useTranslations();
  return (
    <FormField {...props}>
      {({ id, field, controlProps }) => (
        <Select
          name={field.name}
          value={(field.value as string | null | undefined) ?? ""}
          onValueChange={field.onChange}
          disabled={controlProps.disabled}
        >
          <SelectTrigger
            {...controlProps}
            id={id}
            ref={field.ref}
            onBlur={field.onBlur}
            className="w-full"
          >
            <SelectValue placeholder={placeholder ?? t("common.select")} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}

/** On/off setting that applies as a whole (e.g. "Track stock"). Value: `boolean`. */
export function FormSwitchField<T extends FieldValues, N extends FieldPath<T>>(
  props: BaseFieldProps<T, N>,
) {
  return (
    <FormField {...props} orientation="horizontal">
      {({ id, field, controlProps }) => (
        <Switch
          {...controlProps}
          id={id}
          name={field.name}
          ref={field.ref}
          checked={Boolean(field.value)}
          onCheckedChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    </FormField>
  );
}

/** Agreement or opt-in checkbox (e.g. "I accept the terms"). Value: `boolean`. */
export function FormCheckboxField<T extends FieldValues, N extends FieldPath<T>>(
  props: BaseFieldProps<T, N>,
) {
  return (
    <FormField {...props} orientation="horizontal">
      {({ id, field, controlProps }) => (
        <Checkbox
          {...controlProps}
          id={id}
          name={field.name}
          ref={field.ref}
          checked={Boolean(field.value)}
          onCheckedChange={(checked) => field.onChange(checked === true)}
          onBlur={field.onBlur}
        />
      )}
    </FormField>
  );
}
