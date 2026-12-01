import type { Metadata } from "next";

import { TranslatedHeading } from "@/components/shared/translated-heading";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Reset password",
};

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-6">
      <TranslatedHeading
        title="auth.forgotPassword.heading"
        description="auth.forgotPassword.description"
      />
      <ForgotPasswordForm />
    </div>
  );
}
