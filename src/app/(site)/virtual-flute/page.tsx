import { INSTRUMENT_GUIDES } from "@/content/instruments";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { KeyboardInstrumentPlayer } from "@/components/instruments/KeyboardInstrumentPlayer";

export const metadata = buildMetadata("/virtual-flute");

export default function Page() {
  return (
    <InstrumentPage
      guide={INSTRUMENT_GUIDES.flute}
      path="/virtual-flute"
      player={<KeyboardInstrumentPlayer instrument="flute" />}
    />
  );
}
