import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo/metadata";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignInForm } from "@/components/auth/AuthForms";

export const metadata = buildMetadata("/login");

export default function LoginPage() {
  return (
    <AuthShell title="Sign in" lead="Sign in to sync your settings and recordings across devices.">
      {/* The form reads ?next= and ?error= from the URL, which is request-time data. */}
      <Suspense fallback={<div className="h-72" aria-hidden="true" />}>
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
}
