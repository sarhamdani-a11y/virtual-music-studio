/** A sounding note. `release` starts the release phase; `stop` cuts it immediately. */
export interface Voice {
  readonly midi: number;
  release(at: number): void;
  stop(at: number): void;
  onEnded(callback: () => void): void;
}

/**
 * Tracks sounding voices per key, the sustain pedal and polyphony limits.
 * Instruments only implement `createVoice`; note bookkeeping lives here.
 */
export abstract class VoicePool {
  private voices: Voice[] = [];
  private held = new Set<number>();
  private sustained = new Set<number>();
  private sustain = false;

  protected constructor(
    protected readonly context: BaseAudioContext,
    protected readonly maxVoices: number,
  ) {}

  protected abstract createVoice(midi: number, velocity: number, at: number): Voice | null;

  get activeVoices(): number {
    return this.voices.length;
  }

  noteOn(midi: number, velocity = 0.8): void {
    const now = this.context.currentTime;
    // Re-striking a key damps the previous voice of the same key (as on a piano).
    for (const voice of this.voices.filter((v) => v.midi === midi)) voice.release(now + 0.005);
    this.voices = this.voices.filter((v) => v.midi !== midi);

    while (this.voices.length >= this.maxVoices) this.voices.shift()?.stop(now + 0.01);

    const voice = this.createVoice(midi, clampVelocity(velocity), now);
    if (!voice) return;
    this.voices.push(voice);
    voice.onEnded(() => {
      this.voices = this.voices.filter((v) => v !== voice);
    });
    this.held.add(midi);
    this.sustained.delete(midi);
  }

  noteOff(midi: number): void {
    this.held.delete(midi);
    if (this.sustain) {
      this.sustained.add(midi);
      return;
    }
    this.releaseKey(midi);
  }

  setSustain(on: boolean): void {
    this.sustain = on;
    if (!on) {
      for (const midi of this.sustained) if (!this.held.has(midi)) this.releaseKey(midi);
      this.sustained.clear();
    }
  }

  allNotesOff(): void {
    const now = this.context.currentTime;
    for (const voice of this.voices) voice.release(now);
    this.voices = [];
    this.held.clear();
    this.sustained.clear();
  }

  dispose(): void {
    const now = this.context.currentTime;
    for (const voice of this.voices) voice.stop(now + 0.02);
    this.voices = [];
  }

  private releaseKey(midi: number): void {
    const now = this.context.currentTime;
    for (const voice of this.voices) if (voice.midi === midi) voice.release(now);
    this.voices = this.voices.filter((v) => v.midi !== midi);
  }
}

export function clampVelocity(velocity: number): number {
  if (!Number.isFinite(velocity)) return 0.8;
  return Math.min(1, Math.max(0.05, velocity));
}
