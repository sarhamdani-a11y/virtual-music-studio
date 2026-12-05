import { tools } from "@/config/catalog";
import { TOOL_GUIDES } from "@/content/tools";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { MetronomeTool } from "@/components/tools/MetronomeTool";

export const metadata = buildMetadata("/online-metronome");

export default function Page() {
  return (
    <InstrumentPage
      guide={TOOL_GUIDES.metronome}
      path="/online-metronome"
      player={<MetronomeTool />}
      parent={{ name: "Tools", path: "/tools" }}
      relatedItems={tools}
      relatedHeading="More tools"
    />
  );
}
