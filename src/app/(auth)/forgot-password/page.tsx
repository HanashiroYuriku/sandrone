import type { Metadata } from "next";

import { GuestGuard } from "@/components/guards/guest-guard";
import { AuthCardSkeleton } from "@/components/layout/shell-skeletons";
import { TranslatedHeading } from "@/components/shared/translated-heading";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Reset password",
};

export default function ForgotPasswordPage() {
  return (
    <GuestGuard fallback={<AuthCardSkeleton />}>
      <div className="space-y-6">
        <TranslatedHeading
          title="auth.forgotPassword.heading"
          description="auth.forgotPassword.description"
        />
        <ForgotPasswordForm />
      </div>
    </GuestGuard>
  );
}
