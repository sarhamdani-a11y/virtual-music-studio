export interface Instrument {
  /** Starts a note. `velocity` is 0..1. */
  noteOn(midi: number, velocity?: number): void;
  noteOff(midi: number): void;
  /** Sustain pedal: held notes keep sounding after release until the pedal lifts. */
  setSustain(on: boolean): void;
  allNotesOff(): void;
  /** Number of voices currently sounding (used by the UI and tests). */
  readonly activeVoices: number;
  dispose(): void;
}
