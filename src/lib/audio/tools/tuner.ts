import { centsBetween, frequencyToMidi, midiToFrequency, noteName } from "../notes";
import { STANDARD_TUNING } from "../render/guitar";

export interface TunerReading {
  frequency: number;
  midi: number;
  name: string;
  /** Cents from the nearest note (negative = flat). */
  cents: number;
}

/** Nearest equal-tempered note to a frequency. */
export function readingFor(frequency: number, a4 = 440): TunerReading {
  const midi = Math.round(frequencyToMidi(frequency, a4));
  return {
    frequency,
    midi,
    name: noteName(midi),
    cents: centsBetween(frequency, midiToFrequency(midi, a4)),
  };
}

/** Index (0 = low E) of the guitar string closest to the frequency, in cents. */
export function nearestGuitarString(frequency: number, a4 = 440): number {
  let best = 0;
  let bestDistance = Infinity;
  STANDARD_TUNING.forEach((midi, index) => {
    const distance = Math.abs(centsBetween(frequency, midiToFrequency(midi, a4)));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

/** "In tune" window used by the tuner display. */
export const IN_TUNE_CENTS = 5;

/**
 * Smooths successive readings with a median of the last few, so the needle
 * does not jitter. Resets when the note changes.
 */
export class ReadingSmoother {
  private history: number[] = [];

  push(frequency: number): number {
    const last = this.history[this.history.length - 1];
    if (last !== undefined && Math.abs(centsBetween(frequency, last)) > 80) this.history = [];
    this.history.push(frequency);
    if (this.history.length > 5) this.history.shift();
    const sorted = [...this.history].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  reset(): void {
    this.history = [];
  }
}
