"use client";

import { LanguagesIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { isLocale, LOCALE_INFO, LOCALES } from "@/lib/i18n/config";
import { useTranslations } from "@/lib/i18n/react";

/**
 * Language menu for screens without the user menu (sign-in, kiosk). "Automatic" follows
 * the browser's language; a choice is remembered on this device.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, locale, chosen, setLocale } = useTranslations();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={cn("gap-1.5", className)}>
          <LanguagesIcon aria-hidden />
          {/* The visible code is part of the accessible name (WCAG 2.5.3, label in name). */}
          <span className="sr-only">{t("language.change")}: </span>
          <span className="text-xs font-semibold uppercase">{locale}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>{t("language.label")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={chosen ?? "auto"}
          onValueChange={(value) => setLocale(isLocale(value) ? value : null)}
        >
          <DropdownMenuRadioItem value="auto">{t("language.automatic")}</DropdownMenuRadioItem>
          {LOCALES.map((code) => (
            <DropdownMenuRadioItem key={code} value={code} lang={LOCALE_INFO[code].intl}>
              {LOCALE_INFO[code].label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
