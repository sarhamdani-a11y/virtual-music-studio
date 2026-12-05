import type { AudioEngine } from "../engine";
import { renderDrum, type DrumId } from "../render/drums";

export interface DrumPad {
  id: DrumId;
  label: string;
  /** KeyboardEvent.code that triggers the pad. */
  code: string;
  /** Key printed on the pad. */
  key: string;
  /** General MIDI percussion note (channel 10) for MIDI pads. */
  midi: number;
  /** Pads that silence this one (an open hi-hat is choked by the closed one). */
  chokes?: DrumId[];
}

export const DRUM_PADS: readonly DrumPad[] = [
  { id: "crash", label: "Crash", code: "KeyQ", key: "Q", midi: 49 },
  { id: "tom-high", label: "High tom", code: "KeyW", key: "W", midi: 50 },
  { id: "tom-mid", label: "Mid tom", code: "KeyE", key: "E", midi: 47 },
  { id: "ride", label: "Ride", code: "KeyR", key: "R", midi: 51 },
  { id: "hihat-open", label: "Open hi-hat", code: "KeyA", key: "A", midi: 46 },
  { id: "snare", label: "Snare", code: "KeyS", key: "S", midi: 38 },
  { id: "clap", label: "Clap", code: "KeyD", key: "D", midi: 39 },
  { id: "tom-floor", label: "Floor tom", code: "KeyF", key: "F", midi: 41 },
  { id: "hihat-closed", label: "Closed hi-hat", code: "KeyJ", key: "J", midi: 42, chokes: ["hihat-open"] },
  { id: "kick", label: "Kick", code: "Space", key: "Space", midi: 36 },
];

/** One-shot drum voices. Not a VoicePool: drums ring out and never wait for a key release. */
export class DrumKit {
  private sounding = new Map<DrumId, Set<{ source: AudioBufferSourceNode; amp: GainNode }>>();

  constructor(
    private readonly engine: AudioEngine,
    private readonly output: AudioNode,
  ) {}

  get activeVoices(): number {
    let total = 0;
    for (const set of this.sounding.values()) total += set.size;
    return total;
  }

  prewarm(): void {
    for (const pad of DRUM_PADS) this.bufferFor(pad.id);
  }

  hit(id: DrumId, velocity = 0.9): void {
    const context = this.output.context;
    const now = context.currentTime;
    const pad = DRUM_PADS.find((p) => p.id === id);
    for (const choked of pad?.chokes ?? []) this.choke(choked, now);

    const source = context.createBufferSource();
    source.buffer = this.bufferFor(id);
    const amp = context.createGain();
    const v = Math.min(1, Math.max(0.05, velocity));
    amp.gain.value = 0.2 + 0.8 * v * v;
    source.connect(amp).connect(this.output);
    source.start(now);

    const entry = { source, amp };
    const set = this.sounding.get(id) ?? new Set();
    set.add(entry);
    this.sounding.set(id, set);
    source.addEventListener("ended", () => {
      set.delete(entry);
      amp.disconnect();
    });
  }

  /** Plays the pad mapped to a General MIDI percussion note. Returns false if none. */
  hitMidi(midi: number, velocity: number): boolean {
    const pad = DRUM_PADS.find((p) => p.midi === midi);
    if (!pad) return false;
    this.hit(pad.id, velocity);
    return true;
  }

  dispose(): void {
    const now = this.output.context.currentTime;
    for (const id of this.sounding.keys()) this.choke(id, now);
  }

  private choke(id: DrumId, at: number): void {
    for (const { source, amp } of this.sounding.get(id) ?? []) {
      amp.gain.setTargetAtTime(0, at, 0.01);
      source.stop(at + 0.08);
    }
  }

  private bufferFor(id: DrumId): AudioBuffer {
    return this.engine.buffer(`drums:${id}`, () => renderDrum(id));
  }
}
