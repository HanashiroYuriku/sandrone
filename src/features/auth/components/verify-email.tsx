"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheckIcon, LoaderCircleIcon, MailXIcon } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { useVerifyEmail } from "@/features/auth/hooks";
import { getErrorMessage } from "@/lib/api-client";
import { useTranslations } from "@/lib/i18n/react";

/**
 * The page the verification email links to (`/verify-email?token=…`). Verifies on load and
 * shows the outcome. Works whether or not the user is signed in.
 */
export function VerifyEmail() {
  const token = useSearchParams().get("token");
  const verify = useVerifyEmail(token);
  const { t } = useTranslations();

  const continueButton = (
    <Button asChild>
      <Link href="/">{t("auth.verifyEmail.continue")}</Link>
    </Button>
  );

  if (!token) {
    return (
      <EmptyState
        icon={MailXIcon}
        title={t("auth.verifyEmail.failedTitle")}
        description={t("auth.verifyEmail.missingToken")}
        action={continueButton}
      />
    );
  }

  if (verify.isPending) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
        <LoaderCircleIcon aria-hidden className="size-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{t("auth.verifyEmail.verifying")}</p>
      </div>
    );
  }

  if (verify.isError) {
    return (
      <EmptyState
        icon={MailXIcon}
        title={t("auth.verifyEmail.failedTitle")}
        description={getErrorMessage(verify.error)}
        action={continueButton}
      />
    );
  }

  return (
    <EmptyState
      icon={CircleCheckIcon}
      title={t("auth.verifyEmail.doneTitle")}
      description={t("auth.verifyEmail.doneDescription")}
      action={continueButton}
    />
  );
}
