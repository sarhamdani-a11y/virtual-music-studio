import { describe, expect, it } from "vitest";
import { barPattern, clampBpm, clickInterval, tapTempo, TIME_SIGNATURES } from "@/lib/audio/tools/metronome";
import { nearestGuitarString, readingFor, ReadingSmoother } from "@/lib/audio/tools/tuner";
import { detectPitch } from "@/lib/audio/dsp";
import { midiToFrequency } from "@/lib/audio/notes";
import { renderGuitarNote } from "@/lib/audio/render/guitar";

const sig = (id: string) => TIME_SIGNATURES.find((s) => s.id === id)!;

describe("metronome", () => {
  it("accents the first beat and marks group starts", () => {
    expect(barPattern(sig("4/4"), 1)).toEqual(["accent", "beat", "beat", "beat"]);
    expect(barPattern(sig("6/8"), 1)).toEqual(["accent", "beat", "beat", "group", "beat", "beat"]);
    expect(barPattern(sig("3/4"), 2)).toEqual(["accent", "sub", "beat", "sub", "beat", "sub"]);
  });

  it("computes click intervals and clamps tempo", () => {
    expect(clickInterval(120, 1)).toBeCloseTo(0.5);
    expect(clickInterval(120, 4)).toBeCloseTo(0.125);
    expect(clampBpm(5)).toBe(20);
    expect(clampBpm(999)).toBe(300);
    expect(clampBpm(Number.NaN)).toBe(120);
  });

  it("derives tempo from taps and ignores a stale first tap", () => {
    expect(tapTempo([0])).toBeNull();
    expect(tapTempo([0, 500, 1000, 1500])).toBe(120);
    expect(tapTempo([0, 5000, 5600, 6200])).toBe(100);
  });
});

describe("tuner", () => {
  it("reads the nearest note and cents", () => {
    const r = readingFor(440 * Math.pow(2, 10 / 1200));
    expect(r.name).toBe("A4");
    expect(r.cents).toBeCloseTo(10, 5);
    expect(readingFor(82.41).name).toBe("E2");
    expect(readingFor(432, 432).cents).toBeCloseTo(0, 5);
  });

  it("finds the nearest guitar string", () => {
    expect(nearestGuitarString(82)).toBe(0);
    expect(nearestGuitarString(110)).toBe(1);
    expect(nearestGuitarString(196)).toBe(3);
    expect(nearestGuitarString(330)).toBe(5);
  });

  it("detects every open guitar string from a plucked-string recording within 3 cents", () => {
    for (const midi of [40, 45, 50, 55, 59, 64]) {
      const { data, sampleRate } = renderGuitarNote(midi);
      const start = Math.floor(0.3 * sampleRate);
      // Same frame size as the tuner (2048 samples at 48 kHz is about 43 ms; use 4096 at 32 kHz for low E).
      const frequency = detectPitch(data.subarray(start, start + 4096), sampleRate, {
        minFrequency: 60,
        maxFrequency: 1200,
      });
      expect(frequency).not.toBeNull();
      expect(Math.abs(readingFor(frequency!).cents)).toBeLessThan(3);
      expect(readingFor(frequency!).midi).toBe(midi);
      expect(midiToFrequency(midi)).toBeGreaterThan(0);
    }
  });

  it("smooths readings with a median and resets on a new note", () => {
    const s = new ReadingSmoother();
    s.push(440);
    s.push(441);
    expect(s.push(500)).toBe(500);
    s.reset();
    s.push(440);
    s.push(442);
    expect(s.push(441)).toBe(441);
  });
});
