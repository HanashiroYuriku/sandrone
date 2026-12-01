"use client";

import { useState } from "react";
import Link from "next/link";
import { InboxIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { readMockMailbox } from "@/features/auth/mock-handlers";
import { useTranslations } from "@/lib/i18n/react";

/**
 * Mock mode only: the mock API can't send email, so this shows the link the reset email
 * would contain. Loaded on demand and compiled out with the rest of the mock.
 */
export function DemoMailbox({ email }: { email: string }) {
  const { t } = useTranslations();
  // Read once: the request has already completed when this renders.
  const [mail] = useState(() =>
    readMockMailbox().find((entry) => entry.to === email.toLowerCase()),
  );

  if (!mail) return null;

  return (
    <Alert>
      <InboxIcon />
      <AlertTitle>{t("auth.demo.mailboxTitle")}</AlertTitle>
      <AlertDescription className="space-y-2">
        <p>{t("auth.demo.mailboxDescription")}</p>
        <Link href={mail.link} className="font-medium underline underline-offset-4">
          {t("auth.demo.mailboxOpen")}
        </Link>
      </AlertDescription>
    </Alert>
  );
}
