import { Suspense } from "react";
import type { Metadata } from "next";

import { GuestGuard } from "@/components/guards/guest-guard";
import { AuthCardSkeleton } from "@/components/layout/shell-skeletons";
import { TranslatedHeading } from "@/components/shared/translated-heading";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = {
  title: "Choose a new password",
};

/** Opened from the reset email: `/reset-password?token=…`. */
export default function ResetPasswordPage() {
  return (
    <GuestGuard fallback={<AuthCardSkeleton />}>
      <div className="space-y-6">
        <TranslatedHeading
          title="auth.resetPassword.title"
          description="auth.resetPassword.description"
        />
        {/* The form reads ?token=; Suspense lets the static page prerender. */}
        <Suspense fallback={<AuthCardSkeleton />}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </GuestGuard>
  );
}
