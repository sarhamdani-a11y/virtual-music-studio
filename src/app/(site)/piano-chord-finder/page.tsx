import { tools } from "@/config/catalog";
import { TOOL_GUIDES } from "@/content/tools";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { ChordFinderTool } from "@/components/tools/ChordFinderTool";

export const metadata = buildMetadata("/piano-chord-finder");

export default function Page() {
  return (
    <InstrumentPage
      guide={TOOL_GUIDES.chords}
      path="/piano-chord-finder"
      player={<ChordFinderTool />}
      parent={{ name: "Tools", path: "/tools" }}
      relatedItems={tools}
      relatedHeading="More tools"
    />
  );
}
