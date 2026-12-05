import { buildMetadata } from "@/lib/seo/metadata";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignUpForm } from "@/components/auth/AuthForms";

export const metadata = buildMetadata("/signup");

export default function SignUpPage() {
  return (
    <AuthShell
      title="Create an account"
      lead="Instruments work without an account. An account lets you save settings and, soon, recordings."
    >
      <SignUpForm />
    </AuthShell>
  );
}
