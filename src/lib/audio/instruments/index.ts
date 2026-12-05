import type { AudioEngine } from "../engine";
import { PIANO_HIGH, PIANO_LOW, pianoRootFor, renderPianoNote } from "../render/piano";
import { SampledInstrument } from "./sampled";
import { MonophonicLegato, SustainedInstrument } from "./sustained";
import type { Instrument } from "./types";

export type KeyboardInstrumentId = "piano" | "flute" | "violin" | "harmonium";

export interface KeyboardInstrumentSpec {
  id: KeyboardInstrumentId;
  /** Playable range (MIDI). */
  low: number;
  high: number;
  /** Lowest note shown when the page opens. */
  defaultStart: number;
  supportsSustainPedal: boolean;
  monophonic: boolean;
  create(engine: AudioEngine, output: AudioNode): Instrument & { prewarm?: (signal?: AbortSignal) => void };
}

/** Real-instrument ranges: concert flute C4-C7, violin G3-A7, harmonium (3.5 octave) F2-C6. */
export const KEYBOARD_INSTRUMENTS: Record<KeyboardInstrumentId, KeyboardInstrumentSpec> = {
  piano: {
    id: "piano",
    low: PIANO_LOW,
    high: PIANO_HIGH,
    defaultStart: 48,
    supportsSustainPedal: true,
    monophonic: false,
    create: (engine, output) => {
      const piano = new SampledInstrument(engine, output, {
        id: "piano",
        low: PIANO_LOW,
        high: PIANO_HIGH,
        rootFor: pianoRootFor,
        render: (root) => renderPianoNote(root),
        // Dampers stop bass strings more slowly than treble strings.
        releaseTime: (midi) => Math.max(0.04, 0.16 - (midi - PIANO_LOW) * 0.0014),
        maxVoices: 48,
        gain: 0.75,
      });
      // Prewarm the middle five octaves first; others render on demand.
      const prewarmRange = piano.prewarm.bind(piano);
      return Object.assign(piano, {
        prewarm: (signal?: AbortSignal) => prewarmRange(36, 84, signal),
      });
    },
  },
  flute: {
    id: "flute",
    low: 60,
    high: 96,
    defaultStart: 60,
    supportsSustainPedal: false,
    monophonic: true,
    create: (engine, output) =>
      new MonophonicLegato(
        new SustainedInstrument(engine, output, {
          spectrum: "flute",
          low: 60,
          high: 96,
          attack: 0.07,
          release: 0.12,
          vibrato: { depth: 14, rate: 5, delay: 0.35 },
          noise: { level: 0.22, q: 3, attackBoost: 3 },
          brightness: 10,
          maxVoices: 4,
          gain: 0.55,
        }),
      ),
  },
  violin: {
    id: "violin",
    low: 55,
    high: 105,
    defaultStart: 55,
    supportsSustainPedal: false,
    monophonic: false,
    create: (engine, output) =>
      new SustainedInstrument(engine, output, {
        spectrum: "violin",
        low: 55,
        high: 105,
        attack: 0.09,
        release: 0.22,
        vibrato: { depth: 18, rate: 5.6, delay: 0.25 },
        noise: { level: 0.08, q: 1.2, attackBoost: 4 },
        brightness: 18,
        maxVoices: 6,
        gain: 0.38,
      }),
  },
  harmonium: {
    id: "harmonium",
    low: 41,
    high: 84,
    defaultStart: 48,
    supportsSustainPedal: false,
    monophonic: false,
    create: (engine, output) =>
      new SustainedInstrument(engine, output, {
        spectrum: "harmonium",
        low: 41,
        high: 84,
        attack: 0.05,
        release: 0.1,
        // Two reed banks tuned a few cents apart give the harmonium its shimmer.
        unison: [-3.5, 3.5],
        brightness: 20,
        maxVoices: 14,
        gain: 0.3,
      }),
  },
};
