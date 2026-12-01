import type * as React from "react";

import Link from "next/link";

import { Brand } from "@/components/layout/brand";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { siteConfig } from "@/config/site";

/**
 * Minimal centered layout for sign-in and account recovery pages. Pages for guests only
 * (sign in, forgot/reset password) wrap themselves in `GuestGuard`; /verify-email doesn't,
 * since the link may be opened while signed in.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <header className="flex items-center justify-between p-4 sm:p-6">
        <Link href="/" aria-label={siteConfig.name}>
          <Brand />
        </Link>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
