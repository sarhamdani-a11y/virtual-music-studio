import { buildMetadata } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container, PageHeader } from "@/components/ui/primitives";
import { audioSources } from "@/config/audio-assets";

export const metadata = buildMetadata("/audio-licensing");

export default function AudioLicensingPage() {
  return (
    <Container className="max-w-4xl">
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Audio licensing", path: "/audio-licensing" },
        ]}
      />
      <PageHeader
        title="Where our instrument sounds come from"
        lead="Every instrument sound on this site is generated in your browser by our own code. No recorded samples or third-party sound libraries are used yet."
      />
      <section aria-labelledby="sources" className="space-y-4">
        <h2 id="sources" className="text-2xl font-semibold tracking-tight">
          Sound sources
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Instrument
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  How the sound is made
                </th>
                <th scope="col" className="py-2 font-medium">
                  Source and licence
                </th>
              </tr>
            </thead>
            <tbody>
              {audioSources.map((source) => (
                <tr key={source.instrument} className="border-b border-line align-top">
                  <th scope="row" className="py-2 pr-4 font-medium">
                    {source.instrument}
                  </th>
                  <td className="py-2 pr-4">{source.method}</td>
                  <td className="py-2">{source.licence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="recorded" className="mt-12 mb-16 space-y-3">
        <h2 id="recorded" className="text-2xl font-semibold tracking-tight">
          If we add recorded samples
        </h2>
        <p>
          We will only use recordings that are public domain (CC0) or licensed for this use, and this page will list
          each one with its creator, source and licence before it goes live.
        </p>
      </section>
    </Container>
  );
}
