import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthCardSkeleton } from "@/components/layout/shell-skeletons";
import { TranslatedHeading } from "@/components/shared/translated-heading";
import { VerifyEmail } from "@/features/auth/components/verify-email";

export const metadata: Metadata = {
  title: "Verify email",
};

/** Opened from the verification email: `/verify-email?token=…`. Signed in or not. */
export default function VerifyEmailPage() {
  return (
    <div className="space-y-6">
      <TranslatedHeading title="auth.verifyEmail.title" />
      {/* Reads ?token=; Suspense lets the static page prerender. */}
      <Suspense fallback={<AuthCardSkeleton />}>
        <VerifyEmail />
      </Suspense>
    </div>
  );
}
