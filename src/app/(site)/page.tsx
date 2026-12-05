import { categoryLabels, instruments, isLive, tools } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { CatalogGrid } from "@/components/CatalogGrid";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Container } from "@/components/ui/primitives";

export const metadata = buildMetadata("/");

const inputMethods = [
  {
    title: "Computer keyboard",
    body: "Rows of keys map to notes, so you can play melodies and chords without extra hardware.",
  },
  { title: "Mouse and touchpad", body: "Click or tap any key, string or pad. Every control has a visible label." },
  { title: "Touchscreen", body: "Large touch targets and multi-touch for phones and tablets." },
  {
    title: "MIDI keyboards",
    body: "Plug in a MIDI controller in browsers that support Web MIDI (Chrome, Edge, Firefox).",
  },
] as const;

function formatList(items: string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export default function HomePage() {
  const firstLive = instruments.find(isLive);
  const categories = Array.from(new Set(instruments.map((i) => i.category)));

  return (
    <>
      <JsonLdScript data={[organizationJsonLd(), websiteJsonLd()]} />

      <section aria-labelledby="hero-title" className="border-b border-line">
        <Container className="py-20 sm:py-28">
          <p className="mb-4 text-sm font-medium text-accent">Browser-based music studio</p>
          <h1 id="hero-title" className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
            {siteConfig.tagline}.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted">
            Real instrument sounds you can play with your keyboard, mouse, touchscreen or MIDI controller. No downloads,
            no plug-ins.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            {firstLive ? (
              <ButtonLink href={firstLive.path} size="lg">
                Start playing
              </ButtonLink>
            ) : (
              <ButtonLink href="/instruments" size="lg">
                See the instruments
              </ButtonLink>
            )}
            <ButtonLink href="/tools" size="lg" variant="secondary">
              Music tools
            </ButtonLink>
          </div>
          {!firstLive ? (
            <p className="mt-6 text-sm text-muted">
              The first six instruments are in development. Each one is published only after it passes our sound and
              device tests.
            </p>
          ) : null}
        </Container>
      </section>

      <section aria-labelledby="instruments-title">
        <Container className="py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="instruments-title" className="text-3xl font-semibold tracking-tight">
                First instruments
              </h2>
              <p className="mt-2 text-muted">
                Covering {formatList(categories.map((c) => categoryLabels[c].toLowerCase()))} instruments.
              </p>
            </div>
            <ButtonLink href="/instruments" variant="secondary">
              All instruments
            </ButtonLink>
          </div>
          <div className="mt-8">
            <CatalogGrid items={instruments} />
          </div>
        </Container>
      </section>

      <section aria-labelledby="input-title" className="border-y border-line bg-surface">
        <Container className="py-16">
          <h2 id="input-title" className="text-3xl font-semibold tracking-tight">
            Play the way you like
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {inputMethods.map((method) => (
              <li key={method.title}>
                <Card className="h-full bg-bg">
                  <h3 className="font-semibold">{method.title}</h3>
                  <p className="mt-2 text-sm text-muted">{method.body}</p>
                </Card>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="tools-title">
        <Container className="py-16">
          <h2 id="tools-title" className="text-3xl font-semibold tracking-tight">
            Free music tools
          </h2>
          <p className="mt-2 text-muted">Practice tools that run in your browser.</p>
          <div className="mt-8">
            <CatalogGrid items={tools} />
          </div>
        </Container>
      </section>
    </>
  );
}
