import type { AudioEngine } from "../engine";
import { GUITAR_FRETS, STANDARD_TUNING, renderGuitarNote, type ChordShape } from "../render/guitar";
import { SampledInstrument } from "./sampled";

export const GUITAR_LOW = STANDARD_TUNING[0];
export const GUITAR_HIGH = STANDARD_TUNING[STANDARD_TUNING.length - 1] + GUITAR_FRETS;

/**
 * Six independent strings. A string plays one note at a time, so plucking a
 * string again (or strumming) cuts its previous note, as on a real guitar.
 */
export class Guitar {
  private readonly voices: SampledInstrument;
  private stringNotes: (number | null)[] = STANDARD_TUNING.map(() => null);

  constructor(engine: AudioEngine, output: AudioNode) {
    this.voices = new SampledInstrument(engine, output, {
      id: "guitar",
      low: GUITAR_LOW,
      high: GUITAR_HIGH,
      // Roots every two semitones keep repitching within one semitone.
      rootFor: (midi) => midi - ((midi - GUITAR_LOW) % 2),
      render: (root) => renderGuitarNote(root),
      releaseTime: () => 0.08,
      maxVoices: 24,
      gain: 0.9,
    });
  }

  get activeVoices(): number {
    return this.voices.activeVoices;
  }

  prewarm(signal?: AbortSignal): void {
    this.voices.prewarm(GUITAR_LOW, GUITAR_HIGH, signal);
  }

  /** Plucks `string` (0 = low E) at `fret`. */
  pluck(string: number, fret: number, velocity = 0.8): number | null {
    if (string < 0 || string >= STANDARD_TUNING.length || fret < 0 || fret > GUITAR_FRETS) return null;
    const midi = STANDARD_TUNING[string] + fret;
    const previous = this.stringNotes[string];
    if (previous !== null && previous !== midi) this.voices.noteOff(previous);
    this.voices.noteOn(midi, velocity);
    this.stringNotes[string] = midi;
    return midi;
  }

  /**
   * Strums a chord shape. Down strums go from the low string to the high one,
   * up strums the other way, with a short gap between strings.
   */
  strum(shape: ChordShape, direction: "down" | "up" = "down", velocity = 0.8, onString?: (string: number) => void) {
    const order = shape.frets.map((_, i) => i);
    if (direction === "up") order.reverse();
    let delay = 0;
    for (const string of order) {
      const fret = shape.frets[string];
      if (fret === null) continue;
      const strike = () => {
        this.pluck(string, fret, velocity * (direction === "up" ? 0.85 : 1));
        onString?.(string);
      };
      if (delay === 0) strike();
      else setTimeout(strike, delay);
      delay += 14;
    }
  }

  /** Plays a note from a MIDI keyboard on the highest string that can reach it. */
  noteOn(midi: number, velocity = 0.8): void {
    for (let string = STANDARD_TUNING.length - 1; string >= 0; string--) {
      const fret = midi - STANDARD_TUNING[string];
      if (fret >= 0 && fret <= GUITAR_FRETS) {
        this.pluck(string, fret, velocity);
        return;
      }
    }
  }

  /** Strings ring after release (no damping), like letting go of a fretted note. */
  noteOff(): void {}

  /** Palm-mutes every string. */
  mute(): void {
    this.voices.allNotesOff();
    this.stringNotes = this.stringNotes.map(() => null);
  }

  dispose(): void {
    this.voices.dispose();
  }
}
