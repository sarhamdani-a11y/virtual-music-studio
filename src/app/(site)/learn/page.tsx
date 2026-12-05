import { buildMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Badge, Card, Container, PageHeader } from "@/components/ui/primitives";

export const metadata = buildMetadata("/learn");

/** Guides planned for the MVP. Each becomes a link when its page is published. */
const plannedGuides = [
  {
    title: "Learn piano",
    summary: "Find middle C, play your first melodies and chords, and build a daily practice routine.",
  },
  { title: "Learn guitar", summary: "Tune up, hold the guitar, and learn the open chords most beginner songs use." },
  { title: "Piano notes", summary: "A clear chart of every note on the keyboard, with how sharps and flats work." },
  {
    title: "Music theory basics",
    summary: "Rhythm, intervals, scales and chords explained with examples you can play.",
  },
] as const;

export default function LearnPage() {
  return (
    <Container>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Learn Music", path: "/learn" },
        ]}
      />
      <PageHeader
        title="Learn music"
        lead="Short, accurate beginner guides written to be used with the virtual instruments, so you can hear and play every example."
      />
      <ul className="grid gap-4 sm:grid-cols-2">
        {plannedGuides.map((guide) => (
          <li key={guide.title}>
            <Card className="h-full">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold">{guide.title}</h2>
                <Badge>In development</Badge>
              </div>
              <p className="mt-2 text-sm text-muted">{guide.summary}</p>
            </Card>
          </li>
        ))}
      </ul>
    </Container>
  );
}
