import Link from "next/link";
import { siteConfig } from "@/config/site";
import { mainNavRoutes } from "@/config/routes";
import { Container } from "@/components/ui/primitives";
import { AccountNav } from "./AccountNav";
import { MobileNav } from "./MobileNav";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  const items = mainNavRoutes().map((route) => ({ href: route.path, label: route.label }));

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur supports-[backdrop-filter]:bg-bg/75">
      <Container className="relative flex h-16 items-center gap-4">
        <Link href="/" className="mr-2 flex items-center gap-2 text-lg font-semibold tracking-tight">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="text-accent">
            <rect x="3" y="4" width="4" height="16" rx="1.5" fill="currentColor" />
            <rect x="10" y="4" width="4" height="16" rx="1.5" fill="currentColor" opacity="0.7" />
            <rect x="17" y="4" width="4" height="16" rx="1.5" fill="currentColor" opacity="0.45" />
          </svg>
          {siteConfig.name}
        </Link>
        <nav aria-label="Main" className="hidden flex-1 md:block">
          <ul className="flex items-center gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-full px-3 text-sm text-muted hover:bg-surface-2 hover:text-text"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <AccountNav />
          <MobileNav items={items} />
        </div>
      </Container>
    </header>
  );
}
