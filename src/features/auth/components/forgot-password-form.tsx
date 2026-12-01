"use client";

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

export function ForgotPasswordForm() {
  const request = useForgotPassword();
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
  });

  if (request.isSuccess) {
    return (
      <div className="space-y-6">
        <Alert>
          <MailIcon />
          <AlertTitle>Check your inbox</AlertTitle>
          <AlertDescription>
            If an account exists for {request.variables.email}, we sent a link to reset the
            password.
          </AlertDescription>
        </Alert>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">
            <ArrowLeftIcon aria-hidden />
            Back to sign in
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
          label="Email"
          description="We'll email you a link to choose a new password."
          disabled={request.isPending}
          inputProps={{ type: "email", autoComplete: "email", inputMode: "email", autoFocus: true }}
        />

        <SubmitButton
          size="lg"
          className="w-full"
          pending={request.isPending}
          pendingLabel="Sending…"
        >
          Send reset link
        </SubmitButton>
        <Button asChild variant="ghost" className="w-full">
          <Link href="/login">
            <ArrowLeftIcon aria-hidden />
            Back to sign in
          </Link>
        </Button>
      </FieldGroup>
    </form>
  );
}
