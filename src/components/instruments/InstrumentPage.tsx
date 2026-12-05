import Link from "next/link";
import type { ReactNode } from "react";
import { instruments, type CatalogItem } from "@/config/catalog";
import { getRoute } from "@/config/routes";
import type { InstrumentGuide } from "@/content/instruments";
import { webApplicationJsonLd } from "@/lib/seo/jsonld";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { Container } from "@/components/ui/primitives";

/**
 * Shared layout for instrument pages: the player first (above the fold), then
 * a how-to guide, keyboard shortcuts, tips, FAQ and links to related instruments.
 */
export function InstrumentPage({
  guide,
  path,
  player,
  parent = { name: "Instruments", path: "/instruments" },
  relatedItems = instruments,
  relatedHeading = "More instruments",
}: {
  guide: InstrumentGuide;
  path: `/${string}`;
  player: ReactNode;
  parent?: { name: string; path: string };
  relatedItems?: readonly CatalogItem[];
  relatedHeading?: string;
}) {
  const route = getRoute(path);
  const related = relatedItems.filter((i) => i.status === "live" && i.path !== path);

  return (
    <Container>
      <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, parent, { name: guide.h1, path }]} />
      <JsonLdScript data={webApplicationJsonLd({ name: guide.h1, path, description: route.description })} />
      <header className="pt-8 pb-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{guide.h1}</h1>
        <p className="mt-3 max-w-3xl text-muted">{guide.lead}</p>
      </header>

      {player}

      <div className="mt-14 grid gap-12 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-10">
          <section aria-labelledby="how-to">
            <h2 id="how-to" className="text-2xl font-semibold tracking-tight">
              {guide.howToHeading ?? `How to play the ${guide.h1.toLowerCase()}`}
            </h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5">
              {guide.howTo.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="shortcuts">
            <h2 id="shortcuts" className="text-2xl font-semibold tracking-tight">
              Keyboard shortcuts
            </h2>
            <table className="mt-4 w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Keys
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {guide.shortcuts.map((row) => (
                  <tr key={row.keys} className="border-b border-line">
                    <td className="py-2 pr-4 font-mono">{row.keys}</td>
                    <td className="py-2">{row.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section aria-labelledby="faq">
            <h2 id="faq" className="text-2xl font-semibold tracking-tight">
              Questions
            </h2>
            <dl className="mt-4 space-y-5">
              {guide.faq.map((item) => (
                <div key={item.q}>
                  <dt className="font-medium">{item.q}</dt>
                  <dd className="mt-1 text-muted">{item.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <aside className="space-y-10">
          <section aria-labelledby="tips">
            <h2 id="tips" className="text-lg font-semibold">
              Tips
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted">
              {guide.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm">
              <Link href="/supported-devices" className="text-accent hover:underline">
                Supported browsers and devices
              </Link>{" "}
              ·{" "}
              <Link href="/audio-licensing" className="text-accent hover:underline">
                Where the sounds come from
              </Link>
            </p>
          </section>
          <nav aria-labelledby="related">
            <h2 id="related" className="text-lg font-semibold">
              {relatedHeading}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {related.map((item) => (
                <li key={item.id}>
                  <Link href={item.path} className="text-accent hover:underline">
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>
    </Container>
  );
}
