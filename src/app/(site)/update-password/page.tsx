import { buildMetadata } from "@/lib/seo/metadata";
import { AuthShell } from "@/components/auth/AuthShell";
import { UpdatePasswordForm } from "@/components/auth/AuthForms";

export const metadata = buildMetadata("/update-password");

export default function UpdatePasswordPage() {
  return (
    <AuthShell title="Choose a new password">
      <UpdatePasswordForm />
    </AuthShell>
  );
}
