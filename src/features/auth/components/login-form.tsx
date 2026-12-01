"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, EyeOffIcon, LogInIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { FormField, FormInputField } from "@/components/form/form-fields";
import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { FieldGroup } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import dynamic from "next/dynamic";

import { useLogin } from "@/features/auth/hooks";
import { type LoginFormValues, loginFormSchema } from "@/features/auth/schemas";
import { applyServerErrors, SERVER_ERROR_KEY } from "@/lib/form";
import { useTranslations } from "@/lib/i18n/react";

/**
 * Demo account shortcuts. The inline literal test (see MOCK_API_ENABLED in config/env.ts)
 * removes them, and the demo users list, from builds with the mock API off.
 */
const DemoAccounts =
  process.env.NEXT_PUBLIC_ENABLE_MOCK_API !== "false" &&
  process.env.NEXT_PUBLIC_ENABLE_MOCK_API !== "0"
    ? dynamic(() =>
        import("@/features/auth/components/demo-accounts").then((module) => module.DemoAccounts),
      )
    : null;
export function LoginForm() {
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useTranslations();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit(values: LoginFormValues) {
    // Demo account shortcuts call this directly, skipping handleSubmit's reset of root errors.
    form.clearErrors(SERVER_ERROR_KEY);
    login.mutate(values, {
      onError: (error) =>
        applyServerErrors(error, form.setError, { fields: ["email", "password"] }),
    });
  }

  // While redirecting after success the form stays disabled.
  const busy = login.isPending || login.isSuccess;

  return (
    <div className="space-y-6">
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} aria-busy={busy}>
        <FieldGroup>
          <FormRootError errors={form.formState.errors} />

          <FormInputField
            control={form.control}
            name="email"
            label={t("auth.fields.email")}
            disabled={busy}
            inputProps={{
              type: "email",
              autoComplete: "username",
              inputMode: "email",
              autoFocus: true,
            }}
          />

          <FormField
            control={form.control}
            name="password"
            disabled={busy}
            label={t("auth.fields.password")}
            labelAction={
              <Link
                href="/forgot-password"
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {t("auth.signIn.forgot")}
              </Link>
            }
          >
            {({ id, field, controlProps }) => (
              <InputGroup>
                <InputGroupInput
                  {...controlProps}
                  id={id}
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={
                      showPassword ? t("auth.fields.hidePassword") : t("auth.fields.showPassword")
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            )}
          </FormField>

          <SubmitButton
            size="lg"
            className="w-full"
            pending={busy}
            pendingLabel={t("auth.signIn.pending")}
          >
            <LogInIcon aria-hidden />
            {t("auth.signIn.submit")}
          </SubmitButton>
        </FieldGroup>
      </form>

      {DemoAccounts ? (
        <DemoAccounts
          disabled={busy}
          onPick={(values) => {
            form.reset(values);
            onSubmit(values);
          }}
        />
      ) : null}
    </div>
  );
}
