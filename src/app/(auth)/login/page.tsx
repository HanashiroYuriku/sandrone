import type { Metadata } from "next";

import { GuestGuard } from "@/components/guards/guest-guard";
import { AuthCardSkeleton } from "@/components/layout/shell-skeletons";
import { TranslatedHeading } from "@/components/shared/translated-heading";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <GuestGuard fallback={<AuthCardSkeleton />}>
      <div className="space-y-6">
        <TranslatedHeading title="auth.signIn.title" description="auth.signIn.description" />
        <LoginForm />
      </div>
    </GuestGuard>
  );
}
