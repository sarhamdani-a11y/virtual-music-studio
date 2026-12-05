/**
 * Music theory for the chord and scale finders. Notes are spelled correctly
 * (F major contains B♭, not A♯) by assigning letters by scale or chord degree.
 */

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11] as const;
const ACCIDENTALS: Record<number, string> = { [-2]: "𝄫", [-1]: "♭", 0: "", 1: "♯", 2: "𝄪" };

export interface SpelledNote {
  /** Display name, e.g. "B♭". */
  name: string;
  /** Pitch class 0..11 (C = 0). */
  pitchClass: number;
}

/** Root choices offered in the UI, with the usual enharmonic spellings. */
export const ROOTS = ["C", "C♯", "D♭", "D", "E♭", "E", "F", "F♯", "G♭", "G", "A♭", "A", "B♭", "B"] as const;
export type RootName = (typeof ROOTS)[number];

export function parseRoot(name: string): { letter: number; pitchClass: number } {
  const match = /^([A-G])(♯|#|♭|b)?$/.exec(name.trim());
  if (!match) throw new SyntaxError(`Not a root note: "${name}"`);
  const letter = LETTERS.indexOf(match[1] as (typeof LETTERS)[number]);
  const shift = match[2] === "♯" || match[2] === "#" ? 1 : match[2] === "♭" || match[2] === "b" ? -1 : 0;
  return { letter, pitchClass: mod12(LETTER_PITCH[letter] + shift) };
}

/** Spells the note `semitones` above `root`, as scale degree `degree` (1-based, 9 = 2nd an octave up). */
export function spell(root: string, semitones: number, degree: number): SpelledNote {
  const { letter, pitchClass } = parseRoot(root);
  const target = mod12(pitchClass + semitones);
  const noteLetter = (letter + degree - 1) % 7;
  let offset = mod12(target - LETTER_PITCH[noteLetter]);
  if (offset > 6) offset -= 12;
  if (Math.abs(offset) > 2) throw new RangeError(`Cannot spell ${semitones} semitones as degree ${degree} of ${root}`);
  return { name: `${LETTERS[noteLetter]}${ACCIDENTALS[offset]}`, pitchClass: target };
}

/** Parses an interval label such as "1", "♭3", "♯5", "♭♭7", "9" into degree and semitones. */
export function parseInterval(label: string): { degree: number; semitones: number } {
  const match = /^((?:♭|♯|b|#)*)(\d+)$/.exec(label);
  if (!match) throw new SyntaxError(`Not an interval: "${label}"`);
  const degree = Number(match[2]);
  const shift = [...match[1]].reduce((sum, c) => sum + (c === "♯" || c === "#" ? 1 : -1), 0);
  const simple = (degree - 1) % 7;
  const octaves = Math.floor((degree - 1) / 7);
  return { degree, semitones: LETTER_PITCH[simple] + 12 * octaves + shift };
}

export interface ChordType {
  id: string;
  /** Suffix after the root, e.g. "m7". Empty for a major triad. */
  symbol: string;
  name: string;
  intervals: readonly string[];
}

export const CHORD_TYPES: readonly ChordType[] = [
  { id: "major", symbol: "", name: "major", intervals: ["1", "3", "5"] },
  { id: "minor", symbol: "m", name: "minor", intervals: ["1", "♭3", "5"] },
  { id: "dim", symbol: "dim", name: "diminished", intervals: ["1", "♭3", "♭5"] },
  { id: "aug", symbol: "aug", name: "augmented", intervals: ["1", "3", "♯5"] },
  { id: "sus2", symbol: "sus2", name: "suspended 2nd", intervals: ["1", "2", "5"] },
  { id: "sus4", symbol: "sus4", name: "suspended 4th", intervals: ["1", "4", "5"] },
  { id: "6", symbol: "6", name: "major 6th", intervals: ["1", "3", "5", "6"] },
  { id: "m6", symbol: "m6", name: "minor 6th", intervals: ["1", "♭3", "5", "6"] },
  { id: "7", symbol: "7", name: "dominant 7th", intervals: ["1", "3", "5", "♭7"] },
  { id: "maj7", symbol: "maj7", name: "major 7th", intervals: ["1", "3", "5", "7"] },
  { id: "m7", symbol: "m7", name: "minor 7th", intervals: ["1", "♭3", "5", "♭7"] },
  { id: "m7b5", symbol: "m7♭5", name: "half-diminished 7th", intervals: ["1", "♭3", "♭5", "♭7"] },
  { id: "dim7", symbol: "dim7", name: "diminished 7th", intervals: ["1", "♭3", "♭5", "♭♭7"] },
  { id: "mmaj7", symbol: "m(maj7)", name: "minor major 7th", intervals: ["1", "♭3", "5", "7"] },
  { id: "add9", symbol: "add9", name: "added 9th", intervals: ["1", "3", "5", "9"] },
  { id: "9", symbol: "9", name: "dominant 9th", intervals: ["1", "3", "5", "♭7", "9"] },
  { id: "maj9", symbol: "maj9", name: "major 9th", intervals: ["1", "3", "5", "7", "9"] },
  { id: "m9", symbol: "m9", name: "minor 9th", intervals: ["1", "♭3", "5", "♭7", "9"] },
];

export interface ScaleType {
  id: string;
  name: string;
  intervals: readonly string[];
  description: string;
}

export const SCALE_TYPES: readonly ScaleType[] = [
  {
    id: "major",
    name: "Major (Ionian)",
    intervals: ["1", "2", "3", "4", "5", "6", "7"],
    description: "The bright, everyday scale of most pop, folk and classical melodies.",
  },
  {
    id: "natural-minor",
    name: "Natural minor (Aeolian)",
    intervals: ["1", "2", "♭3", "4", "5", "♭6", "♭7"],
    description: "The relative minor of the major scale, with a darker sound.",
  },
  {
    id: "harmonic-minor",
    name: "Harmonic minor",
    intervals: ["1", "2", "♭3", "4", "5", "♭6", "7"],
    description: "Natural minor with a raised 7th, giving a strong pull back to the root.",
  },
  {
    id: "melodic-minor",
    name: "Melodic minor (ascending)",
    intervals: ["1", "2", "♭3", "4", "5", "6", "7"],
    description: "Minor with a raised 6th and 7th; common in jazz.",
  },
  {
    id: "major-pentatonic",
    name: "Major pentatonic",
    intervals: ["1", "2", "3", "5", "6"],
    description: "Five notes with no half steps; hard to play a wrong note.",
  },
  {
    id: "minor-pentatonic",
    name: "Minor pentatonic",
    intervals: ["1", "♭3", "4", "5", "♭7"],
    description: "The basis of most rock and blues soloing.",
  },
  {
    id: "blues",
    name: "Blues",
    intervals: ["1", "♭3", "4", "♭5", "5", "♭7"],
    description: "Minor pentatonic plus the flattened 5th, the 'blue note'.",
  },
  {
    id: "dorian",
    name: "Dorian",
    intervals: ["1", "2", "♭3", "4", "5", "6", "♭7"],
    description: "Minor with a raised 6th; a warm minor sound used in funk and jazz.",
  },
  {
    id: "phrygian",
    name: "Phrygian",
    intervals: ["1", "♭2", "♭3", "4", "5", "♭6", "♭7"],
    description: "Minor with a flattened 2nd; a Spanish or flamenco colour.",
  },
  {
    id: "lydian",
    name: "Lydian",
    intervals: ["1", "2", "3", "♯4", "5", "6", "7"],
    description: "Major with a raised 4th; dreamy and floating.",
  },
  {
    id: "mixolydian",
    name: "Mixolydian",
    intervals: ["1", "2", "3", "4", "5", "6", "♭7"],
    description: "Major with a flattened 7th; rock, blues and folk.",
  },
  {
    id: "locrian",
    name: "Locrian",
    intervals: ["1", "♭2", "♭3", "4", "♭5", "♭6", "♭7"],
    description: "The darkest mode, built on a diminished triad.",
  },
  {
    id: "chromatic",
    name: "Chromatic",
    intervals: ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"],
    description: "All twelve notes, a half step apart.",
  },
];

export interface BuiltNotes {
  notes: SpelledNote[];
  intervals: readonly string[];
  /** Semitones above the root for each note (ascending, may exceed 12 for 9ths). */
  semitones: number[];
}

function build(root: string, intervals: readonly string[], spellLetters: boolean): BuiltNotes {
  const { pitchClass } = parseRoot(root);
  const semitones: number[] = [];
  const notes = intervals.map((label) => {
    const interval = parseInterval(label);
    semitones.push(interval.semitones);
    if (spellLetters) return spell(root, interval.semitones, interval.degree);
    // Chromatic scale: no meaningful letter per degree; use sharps going up, as is conventional.
    return {
      name: SHARP_PITCH_NAMES[mod12(pitchClass + interval.semitones)],
      pitchClass: mod12(pitchClass + interval.semitones),
    };
  });
  return { notes, intervals, semitones };
}

const SHARP_PITCH_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

export function buildChord(root: string, typeId: string): BuiltNotes & { symbol: string; type: ChordType } {
  const type = CHORD_TYPES.find((t) => t.id === typeId);
  if (!type) throw new RangeError(`Unknown chord type "${typeId}"`);
  return { ...build(root, type.intervals, true), symbol: `${root}${type.symbol}`, type };
}

export function buildScale(root: string, typeId: string): BuiltNotes & { type: ScaleType } {
  const type = SCALE_TYPES.find((t) => t.id === typeId);
  if (!type) throw new RangeError(`Unknown scale type "${typeId}"`);
  return { ...build(root, type.intervals, type.id !== "chromatic"), type };
}

/** MIDI notes for a chord voiced upward from `rootMidi`, rotated for an inversion. */
export function chordVoicing(rootMidi: number, semitones: readonly number[], inversion = 0): number[] {
  const notes = semitones.map((s) => rootMidi + s);
  for (let i = 0; i < inversion % notes.length; i++) notes.push(notes.shift()! + 12);
  // Keep 9ths above everything else after inversion.
  return notes.sort((a, b) => a - b);
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}
