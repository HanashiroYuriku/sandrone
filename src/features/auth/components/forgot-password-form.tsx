"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, MailIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { FormInputField } from "@/components/form/form-fields";
import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { useForgotPassword } from "@/features/auth/hooks";
import { type ForgotPasswordFormValues, forgotPasswordFormSchema } from "@/features/auth/schemas";
import { applyServerErrors } from "@/lib/form";
import { useTranslations } from "@/lib/i18n/react";

/** Mock mode only: shows the reset link the email would contain (compiled out otherwise). */
const DemoMailbox =
  process.env.NEXT_PUBLIC_ENABLE_MOCK_API !== "false" &&
  process.env.NEXT_PUBLIC_ENABLE_MOCK_API !== "0"
    ? dynamic(() =>
        import("@/features/auth/components/demo-mailbox").then((module) => module.DemoMailbox),
      )
    : null;
export function ForgotPasswordForm() {
  const request = useForgotPassword();
  const { t } = useTranslations();
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
  });

  if (request.isSuccess) {
    return (
      <div className="space-y-6">
        <Alert>
          <MailIcon />
          <AlertTitle>{t("auth.forgotPassword.sentTitle")}</AlertTitle>
          <AlertDescription>
            {t("auth.forgotPassword.sentDescription", { email: request.variables.email })}
          </AlertDescription>
        </Alert>
        {DemoMailbox ? <DemoMailbox email={request.variables.email} /> : null}
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">
            <ArrowLeftIcon aria-hidden />
            {t("auth.forgotPassword.back")}
          </Link>
        </Button>
      </div>
    );
  }

  function onSubmit(values: ForgotPasswordFormValues) {
    request.mutate(values, {
      onError: (error) => applyServerErrors(error, form.setError, { fields: ["email"] }),
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} aria-busy={request.isPending}>
      <FieldGroup>
        <FormRootError errors={form.formState.errors} />

        <FormInputField
          control={form.control}
          name="email"
          label={t("auth.fields.email")}
          description={t("auth.forgotPassword.hint")}
          disabled={request.isPending}
          inputProps={{ type: "email", autoComplete: "email", inputMode: "email", autoFocus: true }}
        />

        <SubmitButton
          size="lg"
          className="w-full"
          pending={request.isPending}
          pendingLabel={t("auth.forgotPassword.pending")}
        >
          {t("auth.forgotPassword.submit")}
        </SubmitButton>
        <Button asChild variant="ghost" className="w-full">
          <Link href="/login">
            <ArrowLeftIcon aria-hidden />
            {t("auth.forgotPassword.back")}
          </Link>
        </Button>
      </FieldGroup>
    </form>
  );
}
