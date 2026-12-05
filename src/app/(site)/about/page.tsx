import { siteConfig } from "@/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container, PageHeader } from "@/components/ui/primitives";

export const metadata = buildMetadata("/about");

const principles = [
  {
    title: "Real, licensed sounds",
    body: "Every instrument sound comes from an original recording or a library whose licence allows commercial use. We publish where each sound comes from.",
  },
  {
    title: "Nothing fake",
    body: "If a feature is not ready, we say so. No placeholder buttons, invented statistics or made-up reviews.",
  },
  {
    title: "Privacy by default",
    body: "Instruments work without an account. The microphone is only used when you press record, and you can delete your account and data at any time.",
  },
  {
    title: "Built for every device",
    body: "Instruments are designed for keyboards, mice, touchscreens and MIDI controllers, and tested on desktop and mobile browsers before release.",
  },
] as const;

export default function AboutPage() {
  return (
    <Container>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]}
      />
      <PageHeader
        title={`About ${siteConfig.name}`}
        lead="We are building a browser-based music studio where anyone can play, learn and record music without buying instruments or installing software."
      />
      <section aria-labelledby="principles" className="max-w-3xl">
        <h2 id="principles" className="text-2xl font-semibold tracking-tight">
          How we build it
        </h2>
        <dl className="mt-6 space-y-6">
          {principles.map((item) => (
            <div key={item.title}>
              <dt className="font-semibold">{item.title}</dt>
              <dd className="mt-1 text-muted">{item.body}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Container>
  );
}
