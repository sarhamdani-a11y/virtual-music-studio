import { applyFades, createRandom, normalize, onePoleHighpass, onePoleLowpass } from "../dsp";
import { midiToFrequency } from "../notes";
import type { RenderedSound } from "./types";

export const PIANO_LOW = 21; // A0
export const PIANO_HIGH = 108; // C8
export const PIANO_SAMPLE_RATE = 32000;

/** Roots are rendered every `PIANO_ROOT_STEP` semitones and repitched by at most one semitone. */
export const PIANO_ROOT_STEP = 3;

export function pianoRootFor(midi: number): number {
  const clamped = Math.min(PIANO_HIGH, Math.max(PIANO_LOW, Math.round(midi)));
  const offset = (clamped - PIANO_LOW) % PIANO_ROOT_STEP;
  const root = offset <= PIANO_ROOT_STEP / 2 ? clamped - offset : clamped - offset + PIANO_ROOT_STEP;
  return Math.min(PIANO_HIGH, root);
}

/** Seconds of sound rendered for a piano note: long in the bass, short in the treble. */
export function pianoDuration(midi: number): number {
  return Math.max(1.6, Math.min(7, 7 - (midi - PIANO_LOW) * 0.07));
}

/**
 * Physically inspired additive piano model:
 * - partial frequencies follow string inharmonicity f_n = n f0 sqrt(1 + B n^2);
 * - partial amplitudes follow a hammer striking the string at 1/7 of its length;
 * - each partial has a two-stage (prompt + aftersound) decay, faster for high partials;
 * - two detuned strings per note above the low bass give natural beating;
 * - a short filtered noise burst models the hammer thump.
 */
export function renderPianoNote(midi: number, sampleRate = PIANO_SAMPLE_RATE): RenderedSound {
  const f0 = midiToFrequency(midi);
  const length = Math.floor(pianoDuration(midi) * sampleRate);
  const data = new Float32Array(length);

  const inharmonicity = 0.0001 * Math.pow(2, (midi - PIANO_LOW) / 16);
  const baseDecay = 3.5 * Math.pow(2, -(midi - PIANO_LOW) / 24);
  const strikePosition = 1 / 7;
  const partialAmplitude = (n: number, frequency: number) =>
    (Math.abs(Math.sin(Math.PI * n * strikePosition)) / Math.pow(n, 0.85)) * (0.25 + Math.exp(-frequency / 5000));
  // The fundamental is tuned exactly to equal temperament (as an electronic tuner reads it);
  // higher partials are stretched sharp by inharmonicity, as on a real piano.
  const tuningCorrection = 1 / Math.sqrt(1 + inharmonicity);
  const maxFrequency = Math.min(sampleRate * 0.45, 9000);
  const strings = midi >= 33 ? 2 : 1;
  const detuneCents = 0.9;

  for (let n = 1; n <= 28; n++) {
    const partialFrequency = n * f0 * tuningCorrection * Math.sqrt(1 + inharmonicity * n * n);
    if (partialFrequency >= maxFrequency) break;

    const amplitude = partialAmplitude(n, partialFrequency);
    if (amplitude < 1e-4) continue;

    const slowDecay = baseDecay / (1 + partialFrequency / 2200);
    const fastDecay = slowDecay / 5;
    const slowFactor = Math.exp(-1 / (slowDecay * sampleRate));
    const fastFactor = Math.exp(-1 / (fastDecay * sampleRate));

    for (let s = 0; s < strings; s++) {
      const cents = strings === 1 ? 0 : (s === 0 ? -1 : 1) * detuneCents * (1 + n * 0.02);
      const frequency = partialFrequency * Math.pow(2, cents / 1200);
      const step = (2 * Math.PI * frequency) / sampleRate;
      // Rotating phasor: far cheaper than calling Math.sin per sample.
      const cosStep = Math.cos(step);
      const sinStep = Math.sin(step);
      let re = 1;
      let im = 0;
      let slow = (0.35 * amplitude) / strings;
      let fast = (0.65 * amplitude) / strings;
      for (let i = 0; i < length; i++) {
        data[i] += im * (slow + fast);
        const nextRe = re * cosStep - im * sinStep;
        im = re * sinStep + im * cosStep;
        re = nextRe;
        slow *= slowFactor;
        fast *= fastFactor;
        if (slow + fast < 1e-6) break;
      }
    }
  }

  // Hammer thump: 12 ms of low-passed noise, louder and darker in the bass.
  const random = createRandom(midi * 7919);
  const thumpLength = Math.min(length, Math.floor(0.012 * sampleRate));
  const thump = new Float32Array(thumpLength);
  for (let i = 0; i < thumpLength; i++) thump[i] = (random() * 2 - 1) * (1 - i / thumpLength) ** 2;
  onePoleLowpass(thump, sampleRate, Math.min(4000, 400 + f0 * 2));
  onePoleHighpass(thump, sampleRate, 60);
  const peakSoFar = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  for (let i = 0; i < thumpLength; i++) data[i] += thump[i] * peakSoFar * 0.6;

  applyFades(data, sampleRate, 0.001, 0.05);
  return { data: normalize(data, 0.85), sampleRate };
}
