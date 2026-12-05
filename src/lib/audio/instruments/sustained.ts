import type { AudioEngine } from "../engine";
import { midiToFrequency } from "../notes";
import { harmonicAmplitudes, type SpectrumId } from "../spectra";
import { VoicePool, type Voice } from "./voice-pool";

export interface SustainedOptions {
  spectrum: SpectrumId;
  low: number;
  high: number;
  attack: number;
  release: number;
  /** Vibrato depth in cents, rate in Hz and onset delay in seconds. */
  vibrato?: { depth: number; rate: number; delay: number };
  /** Breath or bow noise level relative to the tone, and its band-pass Q. */
  noise?: { level: number; q: number; attackBoost: number };
  /** Extra oscillators detuned in cents (harmonium reed banks). */
  unison?: readonly number[];
  /** Low-pass cutoff as a multiple of the note frequency, capped at 12 kHz. */
  brightness?: number;
  maxVoices?: number;
  gain?: number;
}

/**
 * Oscillator-based instrument for sounds that sustain while a key is held:
 * a pitch-dependent harmonic spectrum, an ADSR-style envelope, delayed
 * vibrato and optional breath or bow noise.
 */
export class SustainedInstrument extends VoicePool {
  private waves = new Map<number, PeriodicWave>();

  constructor(
    private readonly engine: AudioEngine,
    private readonly output: AudioNode,
    private readonly options: SustainedOptions,
  ) {
    super(output.context, options.maxVoices ?? 16);
  }

  protected createVoice(midi: number, velocity: number, at: number): Voice | null {
    const { low, high, attack, release, vibrato, noise, unison = [0], brightness = 14, gain = 0.5 } = this.options;
    if (midi < low || midi > high) return null;
    const context = this.context;
    const frequency = midiToFrequency(midi);
    const peakGain = (gain * (0.35 + 0.65 * velocity)) / Math.sqrt(unison.length);

    const amp = context.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(peakGain * 1.1, at + attack);
    amp.gain.setTargetAtTime(peakGain, at + attack, attack);

    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = Math.min(12000, frequency * brightness * (0.6 + 0.4 * velocity));
    filter.Q.value = 0.3;
    filter.connect(amp).connect(this.output);

    const sources: AudioScheduledSourceNode[] = [];
    const wave = this.waveFor(midi);
    const oscillators = unison.map((cents) => {
      const osc = context.createOscillator();
      osc.setPeriodicWave(wave);
      osc.frequency.value = frequency;
      osc.detune.value = cents;
      osc.connect(filter);
      sources.push(osc);
      return osc;
    });

    if (vibrato) {
      const lfo = context.createOscillator();
      lfo.frequency.value = vibrato.rate;
      const depth = context.createGain();
      depth.gain.setValueAtTime(0, at);
      depth.gain.linearRampToValueAtTime(0, at + vibrato.delay);
      depth.gain.linearRampToValueAtTime(vibrato.depth, at + vibrato.delay + 0.4);
      lfo.connect(depth);
      for (const osc of oscillators) depth.connect(osc.detune);
      sources.push(lfo);
    }

    if (noise) {
      const source = context.createBufferSource();
      source.buffer = this.engine.noiseBuffer();
      source.loop = true;
      source.loopStart = Math.random() * 1.5;
      const band = context.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = Math.min(10000, frequency * 2);
      band.Q.value = noise.q;
      const noiseGain = context.createGain();
      const level = peakGain * noise.level;
      noiseGain.gain.setValueAtTime(0, at);
      noiseGain.gain.linearRampToValueAtTime(level * noise.attackBoost, at + attack * 0.6);
      noiseGain.gain.setTargetAtTime(level, at + attack * 0.6, attack);
      source.connect(band).connect(noiseGain).connect(amp);
      sources.push(source);
    }

    for (const source of sources) source.start(at);

    let ended = false;
    const endAll = (time: number) => {
      for (const source of sources) source.stop(time);
    };
    return {
      midi,
      release: (time) => {
        if (ended) return;
        amp.gain.cancelScheduledValues(time);
        amp.gain.setValueAtTime(amp.gain.value, time);
        amp.gain.setTargetAtTime(0, time, release / 4);
        endAll(time + release * 2);
      },
      stop: (time) => {
        if (ended) return;
        amp.gain.setTargetAtTime(0, time, 0.005);
        endAll(time + 0.05);
      },
      onEnded: (callback) => {
        sources[0].addEventListener("ended", () => {
          ended = true;
          amp.disconnect();
          callback();
        });
      },
    };
  }

  private waveFor(midi: number): PeriodicWave {
    const cached = this.waves.get(midi);
    if (cached) return cached;
    const real = harmonicAmplitudes(this.options.spectrum, midiToFrequency(midi));
    // Sine phase for every harmonic: amplitudes go in the imaginary part.
    const wave = this.context.createPeriodicWave(new Float32Array(real.length), real);
    this.waves.set(midi, wave);
    return wave;
  }
}

/**
 * Monophonic wrapper (flute): only one note sounds at a time. Pressing a new key
 * while another is held moves to it, and releasing it returns to the last key
 * still held, the way a player moves between fingerings.
 */
export class MonophonicLegato {
  private stack: number[] = [];
  private sounding: number | null = null;

  constructor(private readonly inner: SustainedInstrument) {}

  get activeVoices(): number {
    return this.inner.activeVoices;
  }

  noteOn(midi: number, velocity = 0.8): void {
    this.stack = this.stack.filter((m) => m !== midi);
    this.stack.push(midi);
    if (this.sounding !== null) this.inner.noteOff(this.sounding);
    this.inner.noteOn(midi, velocity);
    this.sounding = midi;
  }

  noteOff(midi: number): void {
    const wasTop = this.stack[this.stack.length - 1] === midi;
    this.stack = this.stack.filter((m) => m !== midi);
    if (!wasTop) return;
    this.inner.noteOff(midi);
    this.sounding = null;
    const previous = this.stack[this.stack.length - 1];
    if (previous !== undefined) {
      this.inner.noteOn(previous, 0.7);
      this.sounding = previous;
    }
  }

  setSustain(on: boolean): void {
    this.inner.setSustain(on);
  }

  allNotesOff(): void {
    this.stack = [];
    this.sounding = null;
    this.inner.allNotesOff();
  }

  dispose(): void {
    this.inner.dispose();
  }
}
