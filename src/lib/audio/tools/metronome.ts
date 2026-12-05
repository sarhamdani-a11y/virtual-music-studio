/**
 * Metronome with a look-ahead scheduler: a timer wakes every 25 ms and queues
 * clicks up to 120 ms ahead on the AudioContext clock, so timing stays
 * sample-accurate even when the main thread is busy (Chris Wilson's
 * "A Tale of Two Clocks" pattern).
 */

export const MIN_BPM = 20;
export const MAX_BPM = 300;

export interface TimeSignature {
  id: string;
  beats: number;
  /** Note value of one beat (4 = quarter, 8 = eighth). */
  unit: 4 | 8;
  /** Beats that get a secondary accent (0-based), e.g. 6/8 groups as 3 + 3. */
  groups?: number[];
}

export const TIME_SIGNATURES: readonly TimeSignature[] = [
  { id: "2/4", beats: 2, unit: 4 },
  { id: "3/4", beats: 3, unit: 4 },
  { id: "4/4", beats: 4, unit: 4 },
  { id: "5/4", beats: 5, unit: 4, groups: [3] },
  { id: "6/8", beats: 6, unit: 8, groups: [3] },
  { id: "7/8", beats: 7, unit: 8, groups: [2, 4] },
  { id: "9/8", beats: 9, unit: 8, groups: [3, 6] },
  { id: "12/8", beats: 12, unit: 8, groups: [3, 6, 9] },
];

export type Subdivision = 1 | 2 | 3 | 4;

export type ClickLevel = "accent" | "group" | "beat" | "sub";

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

/** Level of each click in one bar: first beat accented, group starts secondary, subdivisions quiet. */
export function barPattern(signature: TimeSignature, subdivision: Subdivision): ClickLevel[] {
  const pattern: ClickLevel[] = [];
  for (let beat = 0; beat < signature.beats; beat++) {
    pattern.push(beat === 0 ? "accent" : signature.groups?.includes(beat) ? "group" : "beat");
    for (let s = 1; s < subdivision; s++) pattern.push("sub");
  }
  return pattern;
}

/** Seconds between clicks. In x/8 time the BPM counts eighth notes. */
export function clickInterval(bpm: number, subdivision: Subdivision): number {
  return 60 / clampBpm(bpm) / subdivision;
}

/**
 * Tempo from tap times (ms). Uses the last few intervals and ignores a stale
 * tap more than 2 s after the previous one. Returns null until two taps.
 */
export function tapTempo(times: readonly number[]): number | null {
  const recent: number[] = [];
  for (let i = times.length - 1; i > 0 && recent.length < 6; i--) {
    const gap = times[i] - times[i - 1];
    if (gap <= 0 || gap > 2000) break;
    recent.push(gap);
  }
  if (recent.length === 0) return null;
  const average = recent.reduce((a, b) => a + b, 0) / recent.length;
  return clampBpm(60000 / average);
}

const CLICK = {
  accent: { frequency: 1760, gain: 1, length: 0.03 },
  group: { frequency: 1320, gain: 0.75, length: 0.025 },
  beat: { frequency: 880, gain: 0.6, length: 0.025 },
  sub: { frequency: 660, gain: 0.3, length: 0.015 },
} as const;

export interface MetronomeOptions {
  bpm: number;
  signature: TimeSignature;
  subdivision: Subdivision;
  /** Called (on the main thread, close to when it sounds) with the click index in the bar. */
  onClick?: (index: number, level: ClickLevel) => void;
}

export class Metronome {
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private index = 0;
  private options: MetronomeOptions;
  private visualTimers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    private readonly context: AudioContext,
    private readonly output: AudioNode,
    options: MetronomeOptions,
  ) {
    this.options = { ...options, bpm: clampBpm(options.bpm) };
  }

  get running(): boolean {
    return this.timer !== null;
  }

  update(options: Partial<MetronomeOptions>): void {
    const restartBar =
      (options.signature && options.signature.id !== this.options.signature.id) ||
      (options.subdivision && options.subdivision !== this.options.subdivision);
    this.options = { ...this.options, ...options, bpm: clampBpm(options.bpm ?? this.options.bpm) };
    if (restartBar) this.index = 0;
  }

  start(): void {
    if (this.timer) return;
    this.index = 0;
    this.nextTime = this.context.currentTime + 0.06;
    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    for (const t of this.visualTimers) clearTimeout(t);
    this.visualTimers.clear();
  }

  dispose(): void {
    this.stop();
  }

  private schedule(): void {
    const pattern = barPattern(this.options.signature, this.options.subdivision);
    const interval = clickInterval(this.options.bpm, this.options.subdivision);
    // If the tab was in the background, skip missed clicks instead of playing a burst.
    if (this.nextTime < this.context.currentTime - 0.1) this.nextTime = this.context.currentTime + 0.05;
    while (this.nextTime < this.context.currentTime + 0.12) {
      const index = this.index % pattern.length;
      const level = pattern[index];
      this.click(this.nextTime, level);
      const delay = Math.max(0, (this.nextTime - this.context.currentTime) * 1000);
      const timer = setTimeout(() => {
        this.visualTimers.delete(timer);
        this.options.onClick?.(index, level);
      }, delay);
      this.visualTimers.add(timer);
      this.nextTime += interval;
      this.index = (index + 1) % pattern.length;
    }
  }

  private click(time: number, level: ClickLevel): void {
    const { frequency, gain, length } = CLICK[level];
    const osc = this.context.createOscillator();
    osc.type = "sine";
    osc.frequency.value = frequency;
    const amp = this.context.createGain();
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(gain, time + 0.001);
    amp.gain.exponentialRampToValueAtTime(0.001, time + length);
    osc.connect(amp).connect(this.output);
    osc.start(time);
    osc.stop(time + length + 0.01);
    osc.addEventListener("ended", () => amp.disconnect());
  }
}
