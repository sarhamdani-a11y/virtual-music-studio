import type { ReactNode } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { Alert, Card, Container } from "@/components/ui/primitives";

/** Shared frame for account pages. Shows a clear notice when auth is not configured. */
export function AuthShell({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <Container className="flex justify-center py-16">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {lead ? <p className="mt-2 text-sm text-muted">{lead}</p> : null}
        <div className="mt-6 flex flex-col gap-4">
          {!isSupabaseConfigured() ? (
            <Alert tone="info">Accounts are not available yet in this environment.</Alert>
          ) : null}
          {children}
        </div>
      </Card>
    </Container>
  );
}
