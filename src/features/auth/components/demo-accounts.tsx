"use client";

import { Button } from "@/components/ui/button";
import { FieldSeparator } from "@/components/ui/field";
import { DEMO_PASSWORD, demoPermissions, demoUsers } from "@/features/auth/mock-handlers";
import type { LoginFormValues } from "@/features/auth/schemas";
import { useTranslations } from "@/lib/i18n/react";

interface DemoAccountsProps {
  onPick: (values: LoginFormValues) => void;
  disabled?: boolean;
}

/** One-click sign-in with the mock API's demo users, each with different permissions. */
export function DemoAccounts({ onPick, disabled }: DemoAccountsProps) {
  const { t } = useTranslations();
  return (
    <div className="space-y-4">
      <FieldSeparator>{t("auth.demo.title")}</FieldSeparator>
      <ul className="grid gap-2">
        {demoUsers.map((user) => {
          const permissions = demoPermissions(user);
          return (
            <li key={user.id}>
              <Button
                type="button"
                variant="outline"
                className="h-auto w-full justify-between py-2"
                disabled={disabled}
                onClick={() => onPick({ email: user.email, password: DEMO_PASSWORD })}
              >
                <span className="text-left">
                  <span className="block font-medium capitalize">{user.role}</span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {permissions.includes("*")
                    ? t("auth.demo.allAccess")
                    : t("auth.demo.permissions", { count: permissions.length })}
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="text-center text-xs text-muted-foreground">
        {t("auth.demo.hint")} <code className="font-mono">{DEMO_PASSWORD}</code>
      </p>
    </div>
  );
}
