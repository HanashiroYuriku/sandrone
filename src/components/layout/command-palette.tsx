"use client";

import { useMemo } from "react";
import { LanguagesIcon, LogOutIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";

import { useCommandPalette } from "@/components/layout/command-palette-store";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { filterNavigation, navigation } from "@/config/navigation";
import { useLogout, useSession } from "@/features/auth/hooks";
import { useKeyboardShortcut } from "@/hooks/use-keyboard-shortcut";
import { LOCALE_INFO, LOCALES } from "@/lib/i18n/config";
import { useTranslations } from "@/lib/i18n/react";

/**
 * Global Cmd/Ctrl+K palette: jump to any page the user can open, switch theme or language,
 * sign out.
 */
export function CommandPalette() {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { subject } = useSession();
  const logout = useLogout();
  const { open, setOpen, toggle } = useCommandPalette();
  const { t, setLocale } = useTranslations();

  useKeyboardShortcut({ key: "k", mod: true }, toggle);

  const groups = useMemo(() => filterNavigation(navigation, subject), [subject]);

  /** Closes the palette before running the action, so focus returns to the page. */
  function run(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={t("commandPalette.title")}
      description={t("commandPalette.description")}
    >
      {/* The radix-nova CommandDialog is only the dialog frame; <Command> holds the cmdk state. */}
      <Command>
        <CommandInput placeholder={t("commandPalette.placeholder")} />
        <CommandList>
          <CommandEmpty>{t("commandPalette.empty")}</CommandEmpty>

          {groups.map((group) => (
            <CommandGroup key={group.title} heading={t(group.title)}>
              {group.items.map((item) => (
                <CommandItem
                  key={item.href}
                  value={`${t(item.title)} ${item.description ? t(item.description) : ""}`}
                  keywords={item.keywords ? [...item.keywords] : undefined}
                  onSelect={() => run(() => router.push(item.href))}
                >
                  <item.icon />
                  <span>{t(item.title)}</span>
                  {item.description ? (
                    <span className="ml-auto truncate text-xs text-muted-foreground">
                      {t(item.description)}
                    </span>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}

          <CommandSeparator />
          <CommandGroup heading={t("theme.label")}>
            <CommandItem
              value={`theme ${t("theme.label")} ${t("theme.light")}`}
              onSelect={() => run(() => setTheme("light"))}
            >
              <SunIcon />
              {t("theme.light")}
            </CommandItem>
            <CommandItem
              value={`theme ${t("theme.label")} ${t("theme.dark")}`}
              onSelect={() => run(() => setTheme("dark"))}
            >
              <MoonIcon />
              {t("theme.dark")}
            </CommandItem>
            <CommandItem
              value={`theme ${t("theme.label")} ${t("theme.system")}`}
              onSelect={() => run(() => setTheme("system"))}
            >
              <MonitorIcon />
              {t("theme.system")}
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />
          <CommandGroup heading={t("language.label")}>
            {LOCALES.map((locale) => (
              <CommandItem
                key={locale}
                value={`language bahasa ${LOCALE_INFO[locale].label}`}
                onSelect={() => run(() => setLocale(locale))}
              >
                <LanguagesIcon />
                {LOCALE_INFO[locale].label}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />
          <CommandGroup heading={t("account.label")}>
            <CommandItem
              value={`sign out log out keluar ${t("account.signOut")}`}
              disabled={logout.isPending}
              onSelect={() => run(() => logout.mutate())}
            >
              <LogOutIcon />
              {t("account.signOut")}
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
