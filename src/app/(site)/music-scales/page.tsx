import { tools } from "@/config/catalog";
import { TOOL_GUIDES } from "@/content/tools";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { ScaleFinderTool } from "@/components/tools/ScaleFinderTool";

export const metadata = buildMetadata("/music-scales");

export default function Page() {
  return (
    <InstrumentPage
      guide={TOOL_GUIDES.scales}
      path="/music-scales"
      player={<ScaleFinderTool />}
      parent={{ name: "Tools", path: "/tools" }}
      relatedItems={tools}
      relatedHeading="More tools"
    />
  );
}
