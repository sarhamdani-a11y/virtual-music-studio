import type { AudioEngine } from "../engine";
import { midiToFrequency } from "../notes";
import type { RenderedSound } from "../render/types";
import { VoicePool, type Voice } from "./voice-pool";

export interface SampledInstrumentOptions {
  /** Cache-key prefix, unique per instrument. */
  id: string;
  low: number;
  high: number;
  /** Root (rendered) note used for `midi`. */
  rootFor(midi: number): number;
  render(root: number): RenderedSound;
  /** Release time constant in seconds when a key is let go (damper). */
  releaseTime(midi: number): number;
  maxVoices?: number;
  /** Output gain applied to every voice. */
  gain?: number;
}

/**
 * Plays notes from rendered buffers, repitching the nearest root. This is the
 * same playback path recorded samples will use when they are added.
 */
export class SampledInstrument extends VoicePool {
  constructor(
    private readonly engine: AudioEngine,
    private readonly output: AudioNode,
    private readonly options: SampledInstrumentOptions,
  ) {
    super(output.context, options.maxVoices ?? 40);
  }

  /** Renders roots ahead of time, a few per idle slice, so first presses are instant. */
  prewarm(low = this.options.low, high = this.options.high, signal?: AbortSignal): void {
    const roots = Array.from(new Set(rangeOf(low, high).map((m) => this.options.rootFor(m))));
    const step = () => {
      if (signal?.aborted) return;
      const started = performance.now();
      while (roots.length > 0 && performance.now() - started < 12) this.bufferFor(roots.shift()!);
      if (roots.length > 0) schedule(step);
    };
    schedule(step);
  }

  protected createVoice(midi: number, velocity: number, at: number): Voice | null {
    if (midi < this.options.low || midi > this.options.high) return null;
    const root = this.options.rootFor(midi);
    const buffer = this.bufferFor(root);

    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = midiToFrequency(midi) / midiToFrequency(root);

    // Softer notes are quieter and darker, like a lighter hammer or pluck.
    const tone = this.context.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 900 + 11000 * velocity * velocity;
    tone.Q.value = 0.5;

    const amp = this.context.createGain();
    amp.gain.value = (this.options.gain ?? 1) * (0.15 + 0.85 * velocity * velocity);

    source.connect(tone).connect(amp).connect(this.output);
    source.start(at);

    let ended = false;
    const releaseTime = this.options.releaseTime(midi);
    return {
      midi,
      release: (time) => {
        if (ended) return;
        amp.gain.cancelScheduledValues(time);
        amp.gain.setValueAtTime(amp.gain.value, time);
        amp.gain.setTargetAtTime(0, time, releaseTime);
        source.stop(time + releaseTime * 8);
      },
      stop: (time) => {
        if (ended) return;
        amp.gain.setTargetAtTime(0, time, 0.005);
        source.stop(time + 0.05);
      },
      onEnded: (callback) => {
        source.addEventListener("ended", () => {
          ended = true;
          source.disconnect();
          amp.disconnect();
          callback();
        });
      },
    };
  }

  private bufferFor(root: number): AudioBuffer {
    return this.engine.buffer(`${this.options.id}:${root}`, () => this.options.render(root));
  }
}

function rangeOf(low: number, high: number): number[] {
  return Array.from({ length: Math.max(0, high - low + 1) }, (_, i) => low + i);
}

function schedule(callback: () => void): void {
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(callback, { timeout: 500 });
  } else {
    setTimeout(callback, 16);
  }
}
