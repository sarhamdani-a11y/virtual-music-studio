import { describe, expect, it } from "vitest";
import {
  centsBetween,
  frequencyToMidi,
  isBlackKey,
  midiToFrequency,
  noteId,
  noteName,
  parseNote,
  sargamName,
} from "@/lib/audio/notes";
import { KEY_OFFSETS, keyHints, keyLabel, midiForCode } from "@/lib/audio/input/keyboard-map";
import { parseMidiMessage } from "@/lib/audio/input/midi";
import { harmonicAmplitudes, MAX_HARMONIC_FREQUENCY } from "@/lib/audio/spectra";
import { detectPitch } from "@/lib/audio/dsp";
import { KEYBOARD_INSTRUMENTS } from "@/lib/audio/instruments";
import { DRUM_PADS } from "@/lib/audio/instruments/drum-kit";
import { instruments } from "@/config/catalog";
import { getRoute } from "@/config/routes";
import { audioSources } from "@/config/audio-assets";
import { existsSync } from "node:fs";

describe("notes", () => {
  it("converts between MIDI and frequency", () => {
    expect(midiToFrequency(69)).toBe(440);
    expect(midiToFrequency(60)).toBeCloseTo(261.626, 3);
    expect(frequencyToMidi(440)).toBe(69);
    expect(centsBetween(880, 440)).toBeCloseTo(1200);
    expect(() => frequencyToMidi(0)).toThrow(RangeError);
  });

  it("names and parses notes", () => {
    expect(noteName(61)).toBe("C♯4");
    expect(noteId(21)).toBe("A0");
    expect(noteId(108)).toBe("C8");
    expect(parseNote("C4")).toBe(60);
    expect(parseNote("Bb2")).toBe(46);
    expect(parseNote("F#3")).toBe(54);
    expect(() => parseNote("H2")).toThrow(SyntaxError);
    expect([60, 61, 62, 63, 64].map(isBlackKey)).toEqual([false, true, false, true, false]);
  });

  it("gives sargam names relative to Sa", () => {
    expect(sargamName(62, 62)).toBe("Sa");
    expect(sargamName(69, 62)).toBe("Pa");
    expect(sargamName(63, 62)).toBe("re");
    expect(sargamName(68, 62)).toBe("Ma'");
  });
});

describe("computer keyboard map", () => {
  it("maps a chromatic lower octave and an upper octave starting an octave up", () => {
    expect(midiForCode("KeyZ", 48)).toBe(48);
    expect(midiForCode("KeyS", 48)).toBe(49);
    expect(midiForCode("KeyM", 48)).toBe(59);
    expect(midiForCode("KeyQ", 48)).toBe(60);
    expect(midiForCode("KeyI", 48)).toBe(72);
    expect(midiForCode("KeyA", 48)).toBeNull();
  });

  it("covers every semitone from 0 to 31 with no gaps", () => {
    const offsets = new Set(Object.values(KEY_OFFSETS));
    for (let i = 0; i <= 31; i++) expect(offsets.has(i), `offset ${i}`).toBe(true);
  });

  it("labels keys and prefers the upper row where rows overlap", () => {
    expect(keyLabel("Comma")).toBe(",");
    expect(keyLabel("Digit2")).toBe("2");
    expect(keyHints(48).get(60)).toBe("Q");
    expect(keyHints(48).get(48)).toBe("Z");
  });
});

describe("MIDI messages", () => {
  it("parses note on, note off (both forms) and the sustain pedal", () => {
    expect(parseMidiMessage([0x90, 60, 127])).toEqual({ type: "noteOn", note: 60, velocity: 1, channel: 0 });
    expect(parseMidiMessage([0x99, 36, 64])).toMatchObject({ type: "noteOn", note: 36, channel: 9 });
    expect(parseMidiMessage([0x90, 60, 0])).toEqual({ type: "noteOff", note: 60, channel: 0 });
    expect(parseMidiMessage([0x80, 60, 40])).toEqual({ type: "noteOff", note: 60, channel: 0 });
    expect(parseMidiMessage([0xb0, 64, 127])).toEqual({ type: "sustain", on: true });
    expect(parseMidiMessage([0xb0, 64, 0])).toEqual({ type: "sustain", on: false });
    expect(parseMidiMessage([0xb0, 7, 100])).toBeNull();
    expect(parseMidiMessage([0xf8])).toBeNull();
  });
});

describe("sustained-instrument spectra", () => {
  it.each(["flute", "violin", "harmonium"] as const)("%s spectra are finite and alias-free across the range", (id) => {
    const spec = KEYBOARD_INSTRUMENTS[id];
    for (let midi = spec.low; midi <= spec.high; midi++) {
      const f = midiToFrequency(midi);
      const a = harmonicAmplitudes(id, f);
      expect(a[0]).toBe(0);
      expect(a[1]).toBeGreaterThan(0);
      expect((a.length - 1) * f).toBeLessThanOrEqual(MAX_HARMONIC_FREQUENCY);
      expect(Array.from(a).every(Number.isFinite)).toBe(true);
    }
  });

  it.each(["flute", "violin", "harmonium"] as const)(
    "a %s waveform built from the spectrum is heard at its pitch",
    (id) => {
      const sampleRate = 44100;
      const midi = 69;
      const f = midiToFrequency(midi);
      const a = harmonicAmplitudes(id, f);
      const data = new Float32Array(4096);
      for (let i = 0; i < data.length; i++) {
        let v = 0;
        for (let n = 1; n < a.length; n++) v += a[n] * Math.sin((2 * Math.PI * n * f * i) / sampleRate);
        data[i] = v;
      }
      const detected = detectPitch(data, sampleRate)!;
      expect(Math.abs(centsBetween(detected, f))).toBeLessThan(5);
    },
  );
});

describe("instrument registry", () => {
  it("every live instrument has a registered, live, indexable route", () => {
    for (const item of instruments.filter((i) => i.status === "live")) {
      const route = getRoute(item.path);
      expect(route.status).toBe("live");
      expect(route.indexable).toBe(true);
    }
  });

  it("drum pads use unique keys and General MIDI notes", () => {
    expect(new Set(DRUM_PADS.map((p) => p.code)).size).toBe(DRUM_PADS.length);
    expect(new Set(DRUM_PADS.map((p) => p.midi)).size).toBe(DRUM_PADS.length);
  });

  it("every audio source in the licensing register points at real code", () => {
    for (const source of audioSources) expect(existsSync(source.code), source.code).toBe(true);
  });
});
