"use client";

import { useTranslations } from "@/lib/i18n/react";
import type { MessageKey } from "@/lib/i18n/translate";

interface TranslatedHeadingProps {
  title: MessageKey;
  description?: MessageKey;
}

/**
 * A translated `h1` and intro for pages that are Server Components (e.g. sign-in), which
 * can't read the client-side language themselves.
 */
export function TranslatedHeading({ title, description }: TranslatedHeadingProps) {
  const { t } = useTranslations();
  return (
    <div className="space-y-1.5">
      <h1 className="text-2xl font-semibold tracking-tight">{t(title)}</h1>
      {description ? <p className="text-sm text-muted-foreground">{t(description)}</p> : null}
    </div>
  );
}
