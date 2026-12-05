import { applyFades, createRandom, normalize, onePoleHighpass, onePoleLowpass } from "../dsp";
import { midiToFrequency } from "../notes";
import type { RenderedSound } from "./types";

export const GUITAR_SAMPLE_RATE = 32000;

/** Standard tuning, low E (string 6) to high E (string 1), as MIDI numbers. */
export const STANDARD_TUNING = [40, 45, 50, 55, 59, 64] as const;
export const GUITAR_FRETS = 15;

/**
 * Extended Karplus-Strong plucked string (Jaffe and Smith, 1983):
 * a delay line with a two-point averaging loop filter, a first-order
 * all-pass for exact fractional tuning, a loop gain set from the desired
 * decay time, and pluck-position comb filtering of the noise excitation.
 */
export function renderGuitarNote(
  midi: number,
  { sampleRate = GUITAR_SAMPLE_RATE, pluckPosition = 0.18, brightness = 0.7 } = {},
): RenderedSound {
  const frequency = midiToFrequency(midi);
  const decaySeconds = Math.max(1.6, 4.2 - (midi - 40) * 0.07);
  const length = Math.floor(Math.min(decaySeconds + 0.4, 4.5) * sampleRate);
  const out = new Float32Array(length);

  // Loop delay = N (integer delay) + 0.5 (averaging filter) + all-pass delay.
  const period = sampleRate / frequency;
  let integerDelay = Math.floor(period - 0.5 - 0.1);
  let fraction = period - 0.5 - integerDelay;
  if (fraction < 0.1) {
    integerDelay -= 1;
    fraction += 1;
  }
  const allpass = (1 - fraction) / (1 + fraction);

  // T60: amplitude falls by 60 dB after `decaySeconds`.
  const loopGain = Math.pow(10, -3 / (decaySeconds * frequency));

  // Excitation: noise, darkened for a softer pluck, then comb-filtered for pluck position.
  const random = createRandom(midi * 104729 + Math.round(pluckPosition * 1000));
  const excitation = new Float32Array(integerDelay);
  for (let i = 0; i < integerDelay; i++) excitation[i] = random() * 2 - 1;
  onePoleLowpass(excitation, sampleRate, 1200 + brightness * 6000);
  const combOffset = Math.max(1, Math.round(pluckPosition * integerDelay));
  const shaped = new Float32Array(integerDelay);
  for (let i = 0; i < integerDelay; i++) shaped[i] = excitation[i] - (i >= combOffset ? excitation[i - combOffset] : 0);

  const delay = new Float32Array(integerDelay);
  delay.set(shaped);
  let index = 0;
  let previous = 0;
  let allpassIn = 0;
  let allpassOut = 0;

  for (let i = 0; i < length; i++) {
    const current = delay[index];
    const averaged = 0.5 * (current + previous);
    previous = current;
    // First-order all-pass: y[n] = C x[n] + x[n-1] - C y[n-1].
    const tuned = allpass * averaged + allpassIn - allpass * allpassOut;
    allpassIn = averaged;
    allpassOut = tuned;
    delay[index] = tuned * loopGain;
    out[i] = current;
    index = index + 1 === integerDelay ? 0 : index + 1;
  }

  // A light body colour: remove sub-bass rumble and tame fizz.
  onePoleHighpass(out, sampleRate, 70);
  onePoleLowpass(out, sampleRate, 5500);
  applyFades(out, sampleRate, 0.0005, 0.3);
  return { data: normalize(out, 0.8), sampleRate };
}

export interface ChordShape {
  name: string;
  /** Fret per string from low E to high E; null means the string is not played. */
  frets: readonly (number | null)[];
}

export const GUITAR_CHORDS: readonly ChordShape[] = [
  { name: "C", frets: [null, 3, 2, 0, 1, 0] },
  { name: "G", frets: [3, 2, 0, 0, 0, 3] },
  { name: "D", frets: [null, null, 0, 2, 3, 2] },
  { name: "A", frets: [null, 0, 2, 2, 2, 0] },
  { name: "E", frets: [0, 2, 2, 1, 0, 0] },
  { name: "Am", frets: [null, 0, 2, 2, 1, 0] },
  { name: "Em", frets: [0, 2, 2, 0, 0, 0] },
  { name: "Dm", frets: [null, null, 0, 2, 3, 1] },
  { name: "F", frets: [1, 3, 3, 2, 1, 1] },
  { name: "E7", frets: [0, 2, 0, 1, 0, 0] },
];

export function chordMidiNotes(shape: ChordShape, tuning: readonly number[] = STANDARD_TUNING): (number | null)[] {
  return shape.frets.map((fret, string) => (fret === null ? null : tuning[string] + fret));
}
