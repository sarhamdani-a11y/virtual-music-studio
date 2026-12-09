import { createRandom } from "./dsp";
import type { RenderedSound } from "./render/types";

export type EngineState = "idle" | "running" | "suspended" | "unsupported" | "error";

type Listener = () => void;

/**
 * One AudioContext per page, created on the first user gesture (browsers block
 * audio before that). Signal flow:
 *
 *   instruments -> input -> [dry] ------------------------> master -> limiter -> destination
 *                        \-> reverbSend -> convolver -----/                  \-> analyser (meter)
 */
export class AudioEngine {
  private context: AudioContext | null = null;
  private nodes: {
    input: GainNode;
    master: GainNode;
    reverbSend: GainNode;
    limiter: DynamicsCompressorNode;
    analyser: AnalyserNode;
  } | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private noise: AudioBuffer | null = null;
  private listeners = new Set<Listener>();
  private volume = 0.8;
  private reverb = 0.2;
  private failure: string | null = null;

  static isSupported(): boolean {
    return typeof window !== "undefined" && typeof window.AudioContext === "function";
  }

  /**
   * Returns the running context, creating it if needed. Call from a user
   * gesture handler (pointerdown, keydown) so the browser allows playback.
   */
  ensure(): AudioContext | null {
    if (this.context) {
      if (this.context.state === "suspended") void this.context.resume().catch(() => undefined);
      return this.context;
    }
    if (!AudioEngine.isSupported()) {
      this.emit();
      return null;
    }
    try {
      // iOS 17+: the default "ambient" session is muted by the silent switch; an
      // instrument should behave like media playback instead (WebKit bug 237322).
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "playback";
      const context = new AudioContext({ latencyHint: "interactive" });
      this.context = context;
      this.nodes = this.buildGraph(context);
      context.addEventListener("statechange", () => this.emit());
      if (context.state === "suspended") void context.resume().catch(() => undefined);
    } catch (error) {
      this.failure = error instanceof Error ? error.message : String(error);
      this.context = null;
    }
    this.emit();
    return this.context;
  }

  get state(): EngineState {
    if (this.failure) return "error";
    if (!this.context) return AudioEngine.isSupported() || typeof window === "undefined" ? "idle" : "unsupported";
    if (this.context.state === "running") return "running";
    return "suspended";
  }

  get errorMessage(): string | null {
    return this.failure;
  }

  /** Output latency in milliseconds when the browser reports it. */
  get latencyMs(): number | null {
    if (!this.context) return null;
    const seconds = (this.context.outputLatency || 0) + (this.context.baseLatency || 0);
    return seconds > 0 ? Math.round(seconds * 1000) : null;
  }

  /** Bus that instruments connect to. Only valid after ensure() returned a context. */
  get input(): AudioNode {
    if (!this.nodes) throw new Error("AudioEngine.input used before ensure()");
    return this.nodes.input;
  }

  /** Final output (after limiter), for recording. Null before ensure(). */
  get output(): AudioNode | null {
    return this.nodes?.limiter ?? null;
  }

  get analyser(): AnalyserNode | null {
    return this.nodes?.analyser ?? null;
  }

  get currentContext(): AudioContext | null {
    return this.context;
  }

  setVolume(value: number): void {
    this.volume = clamp01(value);
    if (this.context && this.nodes) this.nodes.master.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.02);
  }

  setReverb(value: number): void {
    this.reverb = clamp01(value);
    if (this.context && this.nodes) {
      this.nodes.reverbSend.gain.setTargetAtTime(this.reverb * 0.6, this.context.currentTime, 0.02);
    }
  }

  getVolume(): number {
    return this.volume;
  }

  getReverb(): number {
    return this.reverb;
  }

  /** Copies a rendered sound into an AudioBuffer once and caches it under `key`. */
  buffer(key: string, render: () => RenderedSound): AudioBuffer {
    const cached = this.buffers.get(key);
    if (cached) return cached;
    const { data, sampleRate } = render();
    const buffer = new AudioBuffer({ length: data.length, numberOfChannels: 1, sampleRate });
    buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
    this.buffers.set(key, buffer);
    return buffer;
  }

  hasBuffer(key: string): boolean {
    return this.buffers.has(key);
  }

  /** Two seconds of white noise, shared by breath and bow noise generators. */
  noiseBuffer(): AudioBuffer {
    if (this.noise) return this.noise;
    const sampleRate = this.context?.sampleRate ?? 44100;
    const random = createRandom(42);
    const buffer = new AudioBuffer({ length: sampleRate * 2, numberOfChannels: 1, sampleRate });
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
    this.noise = buffer;
    return buffer;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private buildGraph(context: AudioContext) {
    const input = context.createGain();
    const master = context.createGain();
    master.gain.value = this.volume;
    const reverbSend = context.createGain();
    reverbSend.gain.value = this.reverb * 0.6;
    const convolver = context.createConvolver();
    convolver.buffer = createImpulseResponse(context, 2.2);

    // Gentle limiter so dense chords and drum fills do not clip.
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.15;

    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;

    input.connect(master);
    input.connect(reverbSend);
    reverbSend.connect(convolver);
    convolver.connect(master);
    master.connect(limiter);
    limiter.connect(context.destination);
    limiter.connect(analyser);
    return { input, master, reverbSend, limiter, analyser };
  }
}

/** Synthetic room: exponentially decaying stereo noise with a darker tail. */
function createImpulseResponse(context: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    const random = createRandom(1000 + channel);
    let lowpassed = 0;
    for (let i = 0; i < length; i++) {
      const t = i / context.sampleRate;
      const darkness = Math.min(0.95, 0.3 + t * 0.35);
      lowpassed = darkness * lowpassed + (1 - darkness) * (random() * 2 - 1);
      data[i] =
        lowpassed *
        Math.pow(1 - i / length, 2.5) *
        (i < context.sampleRate * 0.01 ? i / (context.sampleRate * 0.01) : 1);
    }
  }
  return buffer;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

let shared: AudioEngine | null = null;

/** The page-wide engine. Safe to call during render; it creates no audio objects until ensure(). */
export function getAudioEngine(): AudioEngine {
  shared ??= new AudioEngine();
  return shared;
}
