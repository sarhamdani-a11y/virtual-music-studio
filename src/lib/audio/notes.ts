/**
 * Pitch and note-name helpers. Pure functions, shared by the audio engine,
 * the instrument interfaces and (later) the tuner, chord and scale tools.
 * MIDI note numbers are used everywhere: 60 = middle C (C4), 69 = A4.
 */

export const A4_MIDI = 69;
export const A4_FREQUENCY = 440;

export const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"] as const;
const ASCII_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

/** Hindustani sargam names relative to Sa. Komal notes are lower-case, tivra Ma is "Ma'". */
export const SARGAM_NAMES = ["Sa", "re", "Re", "ga", "Ga", "Ma", "Ma'", "Pa", "dha", "Dha", "ni", "Ni"] as const;

export function midiToFrequency(midi: number, a4 = A4_FREQUENCY): number {
  return a4 * Math.pow(2, (midi - A4_MIDI) / 12);
}

/** Fractional MIDI number for a frequency (e.g. 69.1 is 10 cents sharp of A4). */
export function frequencyToMidi(frequency: number, a4 = A4_FREQUENCY): number {
  if (!(frequency > 0)) throw new RangeError(`frequency must be positive, got ${frequency}`);
  return A4_MIDI + 12 * Math.log2(frequency / a4);
}

/** Difference between two frequencies in cents (positive when `actual` is sharp). */
export function centsBetween(actual: number, reference: number): number {
  return 1200 * Math.log2(actual / reference);
}

export function pitchClass(midi: number): number {
  return ((Math.round(midi) % 12) + 12) % 12;
}

export function octaveOf(midi: number): number {
  return Math.floor(Math.round(midi) / 12) - 1;
}

export function isBlackKey(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(pitchClass(midi));
}

/** Display name such as "C♯4". */
export function noteName(midi: number, { octave = true }: { octave?: boolean } = {}): string {
  const name = SHARP_NAMES[pitchClass(midi)];
  return octave ? `${name}${octaveOf(midi)}` : name;
}

/** ASCII name such as "C#4", used in ids and test selectors. */
export function noteId(midi: number): string {
  return `${ASCII_NAMES[pitchClass(midi)]}${octaveOf(midi)}`;
}

/** Sargam name of `midi` when Sa is `saMidi` (any octave). */
export function sargamName(midi: number, saMidi: number): string {
  return SARGAM_NAMES[pitchClass(midi - saMidi)];
}

const NOTE_PATTERN = /^([A-Ga-g])([#♯b♭]?)(-?\d)$/;
const NATURAL_OFFSETS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Parses "C4", "F#3", "Bb2" or "E♭5" to a MIDI number. Throws on invalid input. */
export function parseNote(input: string): number {
  const match = NOTE_PATTERN.exec(input.trim());
  if (!match) throw new SyntaxError(`Not a note name: "${input}"`);
  const [, letter, accidental, octave] = match;
  const offset = accidental === "#" || accidental === "♯" ? 1 : accidental === "b" || accidental === "♭" ? -1 : 0;
  return (Number(octave) + 1) * 12 + NATURAL_OFFSETS[letter.toUpperCase()] + offset;
}

export function midiRange(low: number, high: number): number[] {
  if (high < low) throw new RangeError(`Invalid range ${low}..${high}`);
  return Array.from({ length: high - low + 1 }, (_, i) => low + i);
}
