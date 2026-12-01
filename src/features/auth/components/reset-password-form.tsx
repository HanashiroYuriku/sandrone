"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheckIcon, LinkIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { FormInputField } from "@/components/form/form-fields";
import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { useResetPassword } from "@/features/auth/hooks";
import { LOGIN_PATH } from "@/features/auth/redirect";
import { type ResetPasswordFormValues, resetPasswordFormSchema } from "@/features/auth/schemas";
import { applyServerErrors } from "@/lib/form";
import { useTranslations } from "@/lib/i18n/react";

/**
 * Second half of account recovery: the page the reset email links to
 * (`/reset-password?token=…`). Without a token there is nothing to submit, so it offers a
 * new link instead.
 */
export function ResetPasswordForm() {
  const token = useSearchParams().get("token");
  const reset = useResetPassword();
  const { t } = useTranslations();
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  if (!token) {
    return (
      <EmptyState
        icon={LinkIcon}
        title={t("auth.resetPassword.invalidTitle")}
        description={t("auth.resetPassword.missingToken")}
        action={
          <Button asChild variant="outline">
            <Link href="/forgot-password">{t("auth.resetPassword.requestNew")}</Link>
          </Button>
        }
      />
    );
  }

  if (reset.isSuccess) {
    return (
      <div className="space-y-6">
        <Alert>
          <CircleCheckIcon />
          <AlertTitle>{t("auth.resetPassword.doneTitle")}</AlertTitle>
          <AlertDescription>{t("auth.resetPassword.doneDescription")}</AlertDescription>
        </Alert>
        <Button asChild className="w-full">
          <Link href={LOGIN_PATH}>{t("auth.resetPassword.signIn")}</Link>
        </Button>
      </div>
    );
  }

  function onSubmit(values: ResetPasswordFormValues) {
    reset.mutate(
      { token: token ?? "", password: values.password },
      {
        // A bad or expired token comes back as a general error (root); a weak password
        // as an error on the password field.
        onError: (error) =>
          applyServerErrors(error, form.setError, {
            fields: ["password"],
            rename: { newPassword: "password" },
          }),
      },
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} aria-busy={reset.isPending}>
      <FieldGroup>
        <FormRootError errors={form.formState.errors} />
        <FormInputField
          control={form.control}
          name="password"
          label={t("auth.resetPassword.newPassword")}
          description={t("auth.resetPassword.hint")}
          disabled={reset.isPending}
          inputProps={{ type: "password", autoComplete: "new-password", autoFocus: true }}
        />
        <FormInputField
          control={form.control}
          name="confirmPassword"
          label={t("auth.resetPassword.confirmPassword")}
          disabled={reset.isPending}
          inputProps={{ type: "password", autoComplete: "new-password" }}
        />
        <SubmitButton
          size="lg"
          className="w-full"
          pending={reset.isPending}
          pendingLabel={t("common.saving")}
        >
          {t("auth.resetPassword.submit")}
        </SubmitButton>
        <Button asChild variant="ghost" className="w-full">
          <Link href="/forgot-password">{t("auth.resetPassword.requestNew")}</Link>
        </Button>
      </FieldGroup>
    </form>
  );
}
