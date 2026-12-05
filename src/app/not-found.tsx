import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/primitives";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Container className="py-24">
          <p className="text-sm font-medium text-accent">404</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">Page not found</h1>
          <p className="mt-4 max-w-xl text-muted">
            This page does not exist, or the feature it belongs to is still in development.
          </p>
          <div className="mt-8">
            <ButtonLink href="/">Go to the home page</ButtonLink>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
