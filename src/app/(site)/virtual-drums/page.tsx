import { INSTRUMENT_GUIDES } from "@/content/instruments";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { DrumPlayer } from "@/components/instruments/DrumPlayer";

export const metadata = buildMetadata("/virtual-drums");

export default function Page() {
  return <InstrumentPage guide={INSTRUMENT_GUIDES.drums} path="/virtual-drums" player={<DrumPlayer />} />;
}
