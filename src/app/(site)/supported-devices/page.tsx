import { buildMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container, PageHeader } from "@/components/ui/primitives";

export const metadata = buildMetadata("/supported-devices");

// Keep this table to what was actually tested. Update it after each device test round (TESTING.md).
const BROWSERS = [
  { name: "Chrome (desktop)", audio: "Tested", midi: "Yes", note: "Automated tests run on every change." },
  { name: "Chrome (Android)", audio: "Tested in emulation", midi: "Yes", note: "Real-device test pending." },
  { name: "Edge (desktop)", audio: "Expected to work (same engine as Chrome)", midi: "Yes", note: "Not yet tested." },
  { name: "Firefox (desktop)", audio: "Expected to work", midi: "Yes, version 108 and later", note: "Not yet tested." },
  { name: "Safari (macOS)", audio: "Expected to work", midi: "No", note: "Not yet tested." },
  {
    name: "Safari (iPhone, iPad)",
    audio: "Expected to work",
    midi: "No",
    note: "Not yet tested. On iOS 16 and earlier the silent switch mutes web audio.",
  },
] as const;

export default function SupportedDevicesPage() {
  return (
    <Container className="max-w-4xl">
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Supported devices", path: "/supported-devices" },
        ]}
      />
      <PageHeader
        title="Supported browsers and devices"
        lead="The instruments run in any current browser with the Web Audio API, on computers, phones and tablets. Here is what we have tested so far, and what we have not."
      />

      <section aria-labelledby="browsers" className="space-y-4">
        <h2 id="browsers" className="text-2xl font-semibold tracking-tight">
          Browsers
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Browser
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Instruments
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  MIDI keyboards
                </th>
                <th scope="col" className="py-2 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {BROWSERS.map((row) => (
                <tr key={row.name} className="border-b border-line">
                  <th scope="row" className="py-2 pr-4 font-medium">
                    {row.name}
                  </th>
                  <td className="py-2 pr-4">{row.audio}</td>
                  <td className="py-2 pr-4">{row.midi}</td>
                  <td className="py-2 text-muted">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted">
          MIDI support follows the browser&apos;s Web MIDI API: Chrome, Edge, Samsung Internet and Firefox 108 or later
          have it; Safari on macOS and iOS does not.
        </p>
      </section>

      <section aria-labelledby="phones" className="mt-12 space-y-3">
        <h2 id="phones" className="text-2xl font-semibold tracking-tight">
          Can I use the virtual instruments on my phone?
        </h2>
        <p>
          Yes. Every instrument works with touch, including several fingers at once. Turn the phone sideways to see more
          piano keys or guitar frets. Sound starts after your first tap, because browsers do not allow pages to play
          audio before you interact with them.
        </p>
        <p>
          If you hear nothing on an iPhone or iPad, turn up the media volume and check the silent switch. On iOS 17 and
          later the instruments ask Safari to treat their sound as media playback, so the silent switch should not mute
          them.
        </p>
      </section>

      <section aria-labelledby="latency" className="mt-12 mb-16 space-y-3">
        <h2 id="latency" className="text-2xl font-semibold tracking-tight">
          Delay between pressing a key and hearing it
        </h2>
        <p>
          Bluetooth headphones and speakers add a delay you can hear, often well over a tenth of a second. For playing
          in time, use wired headphones or your device&apos;s own speakers. A MIDI keyboard connected by USB gives the
          most direct feel.
        </p>
      </section>
    </Container>
  );
}
