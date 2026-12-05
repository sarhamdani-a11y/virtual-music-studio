import Link from "next/link";
import { siteConfig } from "@/config/site";
import { footerRoutes, type RouteSection } from "@/config/routes";
import { Container } from "@/components/ui/primitives";

const columns: { heading: string; sections: RouteSection[] }[] = [
  { heading: "Play and create", sections: ["instruments", "studio", "tools"] },
  { heading: "Learn", sections: ["learn"] },
  { heading: "Company", sections: ["company", "pricing"] },
  { heading: "Legal", sections: ["legal"] },
];

export function SiteFooter() {
  const populated = columns
    .map((column) => ({
      heading: column.heading,
      links: column.sections.flatMap((section) => footerRoutes(section)),
    }))
    .filter((column) => column.links.length > 0);

  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-base font-semibold">{siteConfig.name}</p>
          <p className="mt-2 max-w-sm text-sm text-muted">{siteConfig.tagline}.</p>
        </div>
        {populated.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <p className="text-sm font-semibold">{column.heading}</p>
            <ul className="mt-3 space-y-2">
              {column.links.map((route) => (
                <li key={route.path}>
                  <Link href={route.path} className="text-sm text-muted hover:text-text">
                    {route.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container className="border-t border-line py-6">
        <p className="text-sm text-muted">
          © {siteConfig.name}. Pre-release build: features listed as in development are not available yet.
        </p>
      </Container>
    </footer>
  );
}
