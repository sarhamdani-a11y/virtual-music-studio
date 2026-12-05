/**
 * Harmonic spectra for the sustained instruments (flute, violin, harmonium).
 * Each function returns harmonic amplitudes a[1..n] (a[0] is DC and always 0)
 * for a note, ready for `createPeriodicWave`. Spectra depend on pitch, because
 * real instruments have fixed-frequency body resonances (formants).
 */

/** Harmonics above this frequency are dropped to avoid aliasing on 44.1 kHz devices. */
export const MAX_HARMONIC_FREQUENCY = 16000;
export const MAX_HARMONICS = 48;

export type SpectrumId = "flute" | "violin" | "harmonium";

/** Sum of resonance peaks; each tuple is [centre Hz, gain, bandwidth Hz]. */
function resonance(frequency: number, peaks: readonly (readonly [number, number, number])[]): number {
  let total = 0;
  for (const [centre, gain, width] of peaks) {
    const x = (frequency - centre) / width;
    total += gain / (1 + x * x);
  }
  return total;
}

const VIOLIN_BODY = [
  [280, 0.9, 60], // main air resonance
  [460, 1.0, 90], // main wood resonance
  [1050, 0.5, 300],
  [2600, 0.9, 700], // "bridge hill" that gives a violin its brilliance
] as const;

const HARMONIUM_FORMANTS = [
  [600, 0.6, 250],
  [1500, 1.0, 600],
  [3200, 0.4, 900],
] as const;

export function harmonicAmplitudes(id: SpectrumId, fundamental: number): Float32Array {
  const count = Math.max(1, Math.min(MAX_HARMONICS, Math.floor(MAX_HARMONIC_FREQUENCY / fundamental)));
  const amplitudes = new Float32Array(count + 1);

  for (let n = 1; n <= count; n++) {
    const frequency = n * fundamental;
    let a: number;
    switch (id) {
      case "flute": {
        // Mostly fundamental; low notes are breathier with stronger 2nd and 3rd harmonics.
        const richness = Math.min(1, Math.max(0.25, 1.4 - fundamental / 700));
        a = n === 1 ? 1 : (0.55 * richness) / Math.pow(n, 2.2);
        if (n % 2 === 0) a *= 1.25;
        break;
      }
      case "violin":
        // Bowed string (Helmholtz motion) is close to a sawtooth (1/n), shaped by the body.
        a = (1 / n) * (0.25 + resonance(frequency, VIOLIN_BODY)) * Math.exp(-frequency / 7000);
        break;
      case "harmonium":
        // Free reeds are rich in harmonics; the reed chamber adds formants.
        a = (1 / Math.pow(n, 0.75)) * (0.35 + resonance(frequency, HARMONIUM_FORMANTS)) * Math.exp(-frequency / 6000);
        break;
    }
    amplitudes[n] = a;
  }
  return amplitudes;
}
