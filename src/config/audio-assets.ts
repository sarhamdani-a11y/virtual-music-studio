/**
 * Register of every instrument sound and where it comes from. Each entry must
 * be true for the code that ships. When recorded samples are added, list each
 * set here with its source URL, licence, date checked and attribution text
 * (see docs/phase-0/audio-assets.md) before the instrument uses it.
 */
export interface AudioSource {
  instrument: string;
  method: string;
  licence: string;
  /** Repository file that produces the sound. */
  code: string;
}

const OWN_CODE = "Original code written for this site. No third-party audio.";

export const audioSources: readonly AudioSource[] = [
  {
    instrument: "Piano",
    method: "Additive synthesis of inharmonic string partials with a hammer model, rendered in the browser.",
    licence: OWN_CODE,
    code: "src/lib/audio/render/piano.ts",
  },
  {
    instrument: "Acoustic guitar",
    method: "Karplus-Strong plucked-string physical model (Jaffe and Smith extensions), rendered in the browser.",
    licence: OWN_CODE,
    code: "src/lib/audio/render/guitar.ts",
  },
  {
    instrument: "Drum kit",
    method:
      "Synthesised drums: pitch-swept tones for kick and toms, filtered noise for snare and clap, metallic oscillator clusters for cymbals.",
    licence: OWN_CODE,
    code: "src/lib/audio/render/drums.ts",
  },
  {
    instrument: "Flute",
    method:
      "Oscillator with a flute-like harmonic spectrum, breath noise and vibrato, played live with the Web Audio API.",
    licence: OWN_CODE,
    code: "src/lib/audio/spectra.ts",
  },
  {
    instrument: "Violin",
    method: "Bowed-string (sawtooth) spectrum shaped by violin body resonances, with bow noise and delayed vibrato.",
    licence: OWN_CODE,
    code: "src/lib/audio/spectra.ts",
  },
  {
    instrument: "Harmonium",
    method: "Two detuned reed-like oscillator banks with reed-chamber formants, plus an optional Sa-Pa drone.",
    licence: OWN_CODE,
    code: "src/lib/audio/spectra.ts",
  },
  {
    instrument: "Reverb (all instruments)",
    method: "Synthetic room response generated from decaying noise.",
    licence: OWN_CODE,
    code: "src/lib/audio/engine.ts",
  },
];
