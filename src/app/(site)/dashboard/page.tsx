import { Suspense } from "react";
import { signOutAction } from "@/app/actions/auth";
import { requireUser } from "@/lib/auth/dal";
import { buildMetadata } from "@/lib/seo/metadata";
import { Button } from "@/components/ui/Button";
import { Alert, Card, Container, PageHeader } from "@/components/ui/primitives";

export const metadata = buildMetadata("/dashboard");

const notices: Record<string, string> = {
  "password-updated": "Your password has been updated.",
};

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Container>
      <PageHeader title="Dashboard" />
      <Suspense
        fallback={
          <div className="h-40 rounded-card border border-line bg-surface" aria-busy="true">
            <span className="sr-only">Loading your account</span>
          </div>
        }
      >
        <AccountSummary searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function AccountSummary({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  // Server-side verification: the proxy redirect is only an optimisation.
  const user = await requireUser("/dashboard");
  const params = await searchParams;
  const noticeKey = typeof params.notice === "string" ? params.notice : "";
  const notice = notices[noticeKey];

  return (
    <div className="flex flex-col gap-6">
      {notice ? <Alert tone="success">{notice}</Alert> : null}
      <Card>
        <h2 className="text-lg font-semibold">Your account</h2>
        <p className="mt-2 text-sm text-muted">
          Signed in as <span className="font-medium text-text">{user.email ?? "your account"}</span>.
        </p>
        <p className="mt-4 text-sm text-muted">
          Saved recordings, project history and plan details arrive with the recording and billing release.
        </p>
        <form action={signOutAction} className="mt-6">
          <Button type="submit" variant="secondary">
            Sign out
          </Button>
        </form>
      </Card>
    </div>
  );
}
