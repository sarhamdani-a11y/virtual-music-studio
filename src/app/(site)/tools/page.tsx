import { tools } from "@/config/catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CatalogGrid } from "@/components/CatalogGrid";
import { Container, PageHeader } from "@/components/ui/primitives";

export const metadata = buildMetadata("/tools");

export default function ToolsPage() {
  return (
    <Container>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Tools", path: "/tools" },
        ]}
      />
      <PageHeader
        title="Free online music tools"
        lead="Practice and theory tools that run entirely in your browser. Nothing to install, and nothing you play is uploaded."
      />
      <CatalogGrid items={tools} headingLevel="h2" />
    </Container>
  );
}
