import { tools } from "@/config/catalog";
import { TOOL_GUIDES } from "@/content/tools";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { TunerTool } from "@/components/tools/TunerTool";

export const metadata = buildMetadata("/guitar-tuner");

export default function Page() {
  return (
    <InstrumentPage
      guide={TOOL_GUIDES.tuner}
      path="/guitar-tuner"
      player={<TunerTool />}
      parent={{ name: "Tools", path: "/tools" }}
      relatedItems={tools}
      relatedHeading="More tools"
    />
  );
}
