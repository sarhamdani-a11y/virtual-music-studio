import { INSTRUMENT_GUIDES } from "@/content/instruments";
import { buildMetadata } from "@/lib/seo/metadata";
import { InstrumentPage } from "@/components/instruments/InstrumentPage";
import { KeyboardInstrumentPlayer } from "@/components/instruments/KeyboardInstrumentPlayer";

export const metadata = buildMetadata("/virtual-piano");

export default function Page() {
  return (
    <InstrumentPage
      guide={INSTRUMENT_GUIDES.piano}
      path="/virtual-piano"
      player={<KeyboardInstrumentPlayer instrument="piano" />}
    />
  );
}
