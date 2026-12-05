import { categoryLabels, instruments, type InstrumentCategory } from "@/config/catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CatalogGrid } from "@/components/CatalogGrid";
import { Container, PageHeader } from "@/components/ui/primitives";

export const metadata = buildMetadata("/instruments");

export default function InstrumentsPage() {
  const byCategory = new Map<InstrumentCategory, (typeof instruments)[number][]>();
  for (const instrument of instruments) {
    const list = byCategory.get(instrument.category) ?? [];
    list.push(instrument);
    byCategory.set(instrument.category, list);
  }

  return (
    <Container>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Instruments", path: "/instruments" },
        ]}
      />
      <PageHeader
        title="Virtual instruments"
        lead="Each instrument has its own playing interface, built for how that instrument is actually played: keys for piano, strings and frets for guitar, pads for drums."
      />
      <div className="space-y-12">
        {Array.from(byCategory.entries()).map(([category, items]) => (
          <section key={category} aria-labelledby={`cat-${category}`}>
            <h2 id={`cat-${category}`} className="mb-4 text-2xl font-semibold tracking-tight">
              {categoryLabels[category]}
            </h2>
            <CatalogGrid items={items} />
          </section>
        ))}
      </div>
    </Container>
  );
}
