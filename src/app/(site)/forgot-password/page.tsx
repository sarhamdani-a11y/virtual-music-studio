import { buildMetadata } from "@/lib/seo/metadata";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/AuthForms";

export const metadata = buildMetadata("/forgot-password");

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Reset your password" lead="Enter your account email and we'll send you a reset link.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
