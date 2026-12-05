import { describe, expect, it } from "vitest";
import { detectPitch, peak, rms, spectralPeakNear } from "@/lib/audio/dsp";
import { centsBetween, midiToFrequency } from "@/lib/audio/notes";
import { PIANO_HIGH, PIANO_LOW, pianoRootFor, renderPianoNote } from "@/lib/audio/render/piano";
import { GUITAR_CHORDS, STANDARD_TUNING, chordMidiNotes, renderGuitarNote } from "@/lib/audio/render/guitar";
import { renderDrum, type DrumId } from "@/lib/audio/render/drums";

function pitchOf(data: Float32Array, sampleRate: number, fromSeconds: number, seconds = 0.12): number | null {
  const start = Math.floor(fromSeconds * sampleRate);
  return detectPitch(data.subarray(start, start + Math.floor(seconds * sampleRate)), sampleRate, {
    minFrequency: 25,
    maxFrequency: 4500,
  });
}

describe("piano renderer", () => {
  it.each([21, 24, 33, 45, 60, 69, 81, 93, 105])("tunes the fundamental of MIDI %i within 3 cents", (midi) => {
    const { data, sampleRate } = renderPianoNote(midi);
    const expected = midiToFrequency(midi);
    // Analyse at least 40 periods so the DFT can resolve the fundamental.
    const windowLength = Math.floor(Math.max(0.3, 40 / expected) * sampleRate);
    const start = Math.floor(0.05 * sampleRate);
    const measured = spectralPeakNear(data.subarray(start, start + windowLength), sampleRate, expected);
    expect(Math.abs(centsBetween(measured, expected))).toBeLessThan(3);
  });

  it.each([45, 60, 69])("is heard at the right pitch (periodicity within 15 cents) for MIDI %i", (midi) => {
    const { data, sampleRate } = renderPianoNote(midi);
    const frequency = pitchOf(data, sampleRate, 0.15, 0.1);
    expect(frequency).not.toBeNull();
    // Inharmonic partials stretch the periodicity estimate sharp, as on a real piano.
    expect(Math.abs(centsBetween(frequency!, midiToFrequency(midi)))).toBeLessThan(15);
  });

  it("is normalised, never clips and decays", () => {
    const { data, sampleRate } = renderPianoNote(60);
    expect(peak(data)).toBeCloseTo(0.85, 2);
    expect(data.every(Number.isFinite)).toBe(true);
    const early = rms(data, 0, sampleRate * 0.3);
    const late = rms(data, data.length - sampleRate * 0.3);
    expect(late).toBeLessThan(early / 10);
  });

  it("is deterministic", () => {
    expect(renderPianoNote(50).data).toEqual(renderPianoNote(50).data);
  });

  it("maps every key to a root at most one semitone away", () => {
    for (let midi = PIANO_LOW; midi <= PIANO_HIGH; midi++) {
      const root = pianoRootFor(midi);
      expect(Math.abs(root - midi)).toBeLessThanOrEqual(1);
      expect(root).toBeGreaterThanOrEqual(PIANO_LOW);
      expect(root).toBeLessThanOrEqual(PIANO_HIGH);
    }
  });
});

describe("guitar renderer", () => {
  it.each([40, 45, 50, 55, 59, 64, 69, 76])("plucks MIDI %i in tune (within 8 cents)", (midi) => {
    const { data, sampleRate } = renderGuitarNote(midi);
    const frequency = pitchOf(data, sampleRate, 0.2, 0.15);
    expect(frequency).not.toBeNull();
    expect(Math.abs(centsBetween(frequency!, midiToFrequency(midi)))).toBeLessThan(8);
  });

  it("produces finite, decaying output", () => {
    const { data, sampleRate } = renderGuitarNote(52);
    expect(data.every(Number.isFinite)).toBe(true);
    expect(rms(data, data.length - sampleRate * 0.3)).toBeLessThan(rms(data, 0, sampleRate * 0.3) / 10);
  });

  it("resolves chord shapes to notes in standard tuning", () => {
    const c = GUITAR_CHORDS.find((chord) => chord.name === "C")!;
    expect(chordMidiNotes(c)).toEqual([null, 48, 52, 55, 60, 64]);
    for (const chord of GUITAR_CHORDS) expect(chord.frets).toHaveLength(STANDARD_TUNING.length);
  });
});

describe("drum renderer", () => {
  const ids: DrumId[] = [
    "kick",
    "snare",
    "hihat-closed",
    "hihat-open",
    "tom-high",
    "tom-mid",
    "tom-floor",
    "crash",
    "ride",
    "clap",
  ];

  it.each(ids)("renders %s as a finite, normalised, decaying sound", (id) => {
    const { data, sampleRate } = renderDrum(id);
    expect(data.every(Number.isFinite)).toBe(true);
    expect(peak(data)).toBeCloseTo(0.9, 2);
    const head = rms(data, 0, Math.floor(sampleRate * 0.05));
    const tail = rms(data, data.length - Math.floor(sampleRate * 0.05));
    expect(tail).toBeLessThan(head / 5);
  });

  it("tunes the kick below the toms and the toms in order", () => {
    const at = (id: DrumId) => {
      const { data, sampleRate } = renderDrum(id);
      return pitchOf(data, sampleRate, 0.12, 0.1)!;
    };
    const kick = at("kick");
    const floor = at("tom-floor");
    const mid = at("tom-mid");
    const high = at("tom-high");
    expect(kick).toBeLessThan(floor);
    expect(floor).toBeLessThan(mid);
    expect(mid).toBeLessThan(high);
  });
});
