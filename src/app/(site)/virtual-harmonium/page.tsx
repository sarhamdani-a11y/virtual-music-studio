import { INSTRUMENT_GUIDES } from "@/content/instruments";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { KeyboardInstrumentPlayer } from "@/components/instruments/KeyboardInstrumentPlayer";

export const metadata = buildMetadata("/virtual-harmonium");

export default function Page() {
  return (
    <InstrumentPage
      guide={INSTRUMENT_GUIDES.harmonium}
      path="/virtual-harmonium"
      player={<KeyboardInstrumentPlayer instrument="harmonium" />}
    />
  );
}
