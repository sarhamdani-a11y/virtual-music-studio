import Link from "next/link";
import type { CatalogItem } from "@/config/catalog";
import { Badge, Card } from "@/components/ui/primitives";

/**
 * Lists catalogue items. Live items link to their page; items still in
 * development are shown with a status badge and are deliberately not links.
 */
export function CatalogGrid({
  items,
  headingLevel = "h3",
}: {
  items: readonly CatalogItem[];
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.id}>
          <Card className="h-full">
            <div className="flex items-start justify-between gap-3">
              <Heading className="text-lg font-semibold">
                {item.status === "live" ? (
                  <Link href={item.path} className="hover:text-accent">
                    {item.name}
                  </Link>
                ) : (
                  item.name
                )}
              </Heading>
              {item.status === "live" ? <Badge tone="success">Available</Badge> : <Badge>In development</Badge>}
            </div>
            <p className="mt-2 text-sm text-muted">{item.summary}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}
