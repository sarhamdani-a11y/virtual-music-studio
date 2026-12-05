/**
 * Instrument and tool catalogue.
 *
 * `status` is the release status of the playable experience, not of a marketing page.
 * An item becomes "live" only after it passes the Phase 2 audio test matrix
 * (see TESTING.md). Until then it is shown as "In development" and never linked.
 */
import type { RouteStatus } from "./routes";

export type InstrumentCategory = "keyboard" | "strings" | "percussion" | "wind" | "traditional" | "electronic";

export interface CatalogItem {
  id: string;
  name: string;
  path: `/${string}`;
  summary: string;
  status: RouteStatus;
  /** Roadmap phase in which this item is expected to ship. */
  phase: number;
}

export interface Instrument extends CatalogItem {
  category: InstrumentCategory;
}

export const categoryLabels: Record<InstrumentCategory, string> = {
  keyboard: "Keyboard",
  strings: "Strings",
  percussion: "Drums and percussion",
  wind: "Wind",
  traditional: "Traditional",
  electronic: "Electronic",
};

export const instruments: readonly Instrument[] = [
  {
    id: "piano",
    name: "Piano",
    path: "/virtual-piano",
    category: "keyboard",
    status: "planned",
    phase: 2,
    summary: "Full 88-key grand piano with sustain pedal, note labels and computer-keyboard mapping.",
  },
  {
    id: "guitar",
    name: "Acoustic guitar",
    path: "/virtual-guitar",
    category: "strings",
    status: "planned",
    phase: 2,
    summary: "Six strings with a fretboard, strumming and chord shapes.",
  },
  {
    id: "drums",
    name: "Drum kit",
    path: "/virtual-drums",
    category: "percussion",
    status: "planned",
    phase: 2,
    summary: "Touch-friendly drum pads with kick, snare, toms, hi-hat and cymbals.",
  },
  {
    id: "flute",
    name: "Flute",
    path: "/virtual-flute",
    category: "wind",
    status: "planned",
    phase: 2,
    summary: "Concert flute played from the keyboard or on screen.",
  },
  {
    id: "violin",
    name: "Violin",
    path: "/virtual-violin",
    category: "strings",
    status: "planned",
    phase: 2,
    summary: "Violin across its full range with sustained bowed notes.",
  },
  {
    id: "harmonium",
    name: "Harmonium",
    path: "/virtual-harmonium",
    category: "traditional",
    status: "planned",
    phase: 2,
    summary: "Hand harmonium with drones, made for practising ragas, bhajans and kirtan.",
  },
] as const;

export const tools: readonly CatalogItem[] = [
  {
    id: "metronome",
    name: "Metronome",
    path: "/online-metronome",
    status: "planned",
    phase: 2,
    summary: "Accurate click with adjustable tempo, time signature and accents.",
  },
  {
    id: "tuner",
    name: "Guitar tuner",
    path: "/guitar-tuner",
    status: "planned",
    phase: 2,
    summary: "Tune with your microphone or by ear with reference tones.",
  },
  {
    id: "piano-chords",
    name: "Piano chord finder",
    path: "/piano-chord-finder",
    status: "planned",
    phase: 2,
    summary: "See and hear any chord on the piano keyboard.",
  },
  {
    id: "scales",
    name: "Scale finder",
    path: "/music-scales",
    status: "planned",
    phase: 2,
    summary: "Find the notes of any major, minor or modal scale and play them.",
  },
] as const;

export const isLive = (item: CatalogItem): boolean => item.status === "live";
