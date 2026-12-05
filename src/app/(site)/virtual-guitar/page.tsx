import { INSTRUMENT_GUIDES } from "@/content/instruments";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { GuitarPlayer } from "@/components/instruments/GuitarPlayer";

export const metadata = buildMetadata("/virtual-guitar");

export default function Page() {
  return <InstrumentPage guide={INSTRUMENT_GUIDES.guitar} path="/virtual-guitar" player={<GuitarPlayer />} />;
}
