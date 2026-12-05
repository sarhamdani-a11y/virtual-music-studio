import { describe, expect, it } from "vitest";
import {
  buildChord,
  buildScale,
  chordVoicing,
  parseInterval,
  ROOTS,
  SCALE_TYPES,
  CHORD_TYPES,
  spell,
} from "@/lib/theory";

const names = (r: { notes: { name: string }[] }) => r.notes.map((n) => n.name).join(" ");

describe("spelling", () => {
  it("spells major scales with one letter per degree", () => {
    expect(names(buildScale("C", "major"))).toBe("C D E F G A B");
    expect(names(buildScale("F", "major"))).toBe("F G A B♭ C D E");
    expect(names(buildScale("F♯", "major"))).toBe("F♯ G♯ A♯ B C♯ D♯ E♯");
    expect(names(buildScale("D♭", "major"))).toBe("D♭ E♭ F G♭ A♭ B♭ C");
  });

  it("spells minor and modal scales", () => {
    expect(names(buildScale("A", "natural-minor"))).toBe("A B C D E F G");
    expect(names(buildScale("A", "harmonic-minor"))).toBe("A B C D E F G♯");
    expect(names(buildScale("D", "dorian"))).toBe("D E F G A B C");
    expect(names(buildScale("E", "phrygian"))).toBe("E F G A B C D");
    expect(names(buildScale("F", "lydian"))).toBe("F G A B C D E");
    expect(names(buildScale("G", "mixolydian"))).toBe("G A B C D E F");
    expect(names(buildScale("B", "locrian"))).toBe("B C D E F G A");
    expect(names(buildScale("A", "minor-pentatonic"))).toBe("A C D E G");
    expect(names(buildScale("A", "blues"))).toBe("A C D E♭ E G");
    expect(buildScale("C", "chromatic").notes).toHaveLength(12);
  });

  it("spells chords", () => {
    expect(buildChord("C", "major").symbol).toBe("C");
    expect(names(buildChord("C", "major"))).toBe("C E G");
    expect(names(buildChord("E♭", "minor"))).toBe("E♭ G♭ B♭");
    expect(names(buildChord("B", "dim"))).toBe("B D F");
    expect(names(buildChord("C", "aug"))).toBe("C E G♯");
    expect(names(buildChord("G", "7"))).toBe("G B D F");
    expect(names(buildChord("C", "dim7"))).toBe("C E♭ G♭ B𝄫");
    expect(names(buildChord("D", "m7b5"))).toBe("D F A♭ C");
    expect(names(buildChord("C", "9"))).toBe("C E G B♭ D");
    expect(buildChord("F♯", "m7").symbol).toBe("F♯m7");
  });

  it("can build every chord and scale type on every root", () => {
    for (const root of ROOTS) {
      for (const t of CHORD_TYPES) expect(() => buildChord(root, t.id)).not.toThrow();
      for (const t of SCALE_TYPES) expect(() => buildScale(root, t.id)).not.toThrow();
    }
  });

  it("parses intervals and rejects nonsense", () => {
    expect(parseInterval("♭7")).toEqual({ degree: 7, semitones: 10 });
    expect(parseInterval("9")).toEqual({ degree: 9, semitones: 14 });
    expect(parseInterval("♭♭7").semitones).toBe(9);
    expect(() => parseInterval("x3")).toThrow();
    expect(spell("C", 6, 4).name).toBe("F♯");
    expect(spell("C", 6, 5).name).toBe("G♭");
  });
});

describe("voicing", () => {
  it("voices and inverts chords", () => {
    expect(chordVoicing(60, [0, 4, 7])).toEqual([60, 64, 67]);
    expect(chordVoicing(60, [0, 4, 7], 1)).toEqual([64, 67, 72]);
    expect(chordVoicing(60, [0, 4, 7], 2)).toEqual([67, 72, 76]);
  });
});
