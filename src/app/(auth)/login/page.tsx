import type { Metadata } from "next";

import { TranslatedHeading } from "@/components/shared/translated-heading";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <TranslatedHeading title="auth.signIn.title" description="auth.signIn.description" />
      <LoginForm />
    </div>
  );
}
