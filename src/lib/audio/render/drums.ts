import { applyFades, createRandom, normalize, onePoleHighpass, onePoleLowpass } from "../dsp";
import type { RenderedSound } from "./types";

export const DRUM_SAMPLE_RATE = 44100;

export type DrumId =
  "kick" | "snare" | "hihat-closed" | "hihat-open" | "tom-high" | "tom-mid" | "tom-floor" | "crash" | "ride" | "clap";

/** Square-wave partial ratios of a classic analogue cymbal circuit, which give a metallic, inharmonic tone. */
const METAL_FREQUENCIES = [205.3, 304.4, 369.6, 522.7, 540, 800];

function seconds(sampleRate: number, s: number): Float32Array {
  return new Float32Array(Math.floor(s * sampleRate));
}

function pitchedDrum(
  sampleRate: number,
  {
    start,
    end,
    sweep,
    decay,
    length,
    noise,
    seed,
  }: {
    start: number;
    end: number;
    sweep: number;
    decay: number;
    length: number;
    noise: number;
    seed: number;
  },
): Float32Array {
  const data = seconds(sampleRate, length);
  const random = createRandom(seed);
  let phase = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    const frequency = end + (start - end) * Math.exp(-t / sweep);
    phase += (2 * Math.PI * frequency) / sampleRate;
    const envelope = Math.exp(-t / decay);
    const click = noise * (random() * 2 - 1) * Math.exp(-t / 0.004);
    data[i] = Math.sin(phase) * envelope + click;
  }
  return data;
}

function metal(sampleRate: number, length: number, decay: number, highpass: number, pitch = 1): Float32Array {
  const data = seconds(sampleRate, length);
  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    let sum = 0;
    for (const f of METAL_FREQUENCIES) sum += Math.sin(2 * Math.PI * f * 1.7 * pitch * t) >= 0 ? 1 : -1;
    data[i] = (sum / METAL_FREQUENCIES.length) * Math.exp(-t / decay);
  }
  onePoleHighpass(data, sampleRate, highpass);
  onePoleHighpass(data, sampleRate, highpass);
  return data;
}

function noiseBurst(sampleRate: number, length: number, decay: number, seed: number): Float32Array {
  const data = seconds(sampleRate, length);
  const random = createRandom(seed);
  for (let i = 0; i < data.length; i++) data[i] = (random() * 2 - 1) * Math.exp(-i / sampleRate / decay);
  return data;
}

function mix(target: Float32Array, source: Float32Array, gain: number): Float32Array {
  for (let i = 0; i < Math.min(target.length, source.length); i++) target[i] += source[i] * gain;
  return target;
}

export function renderDrum(id: DrumId, sampleRate = DRUM_SAMPLE_RATE): RenderedSound {
  let data: Float32Array;
  switch (id) {
    case "kick":
      data = pitchedDrum(sampleRate, {
        start: 160,
        end: 48,
        sweep: 0.035,
        decay: 0.28,
        length: 0.7,
        noise: 0.25,
        seed: 1,
      });
      onePoleLowpass(data, sampleRate, 3000);
      break;
    case "snare": {
      const body = pitchedDrum(sampleRate, {
        start: 260,
        end: 185,
        sweep: 0.02,
        decay: 0.09,
        length: 0.4,
        noise: 0,
        seed: 2,
      });
      const wires = noiseBurst(sampleRate, 0.4, 0.11, 3);
      onePoleHighpass(wires, sampleRate, 1200);
      onePoleLowpass(wires, sampleRate, 9000);
      data = mix(body, wires, 1.4);
      break;
    }
    case "hihat-closed":
      data = metal(sampleRate, 0.18, 0.035, 7000);
      mix(data, onePoleHighpass(noiseBurst(sampleRate, 0.18, 0.03, 4), sampleRate, 8000), 0.4);
      break;
    case "hihat-open":
      data = metal(sampleRate, 0.9, 0.3, 7000);
      mix(data, onePoleHighpass(noiseBurst(sampleRate, 0.9, 0.25, 5), sampleRate, 8000), 0.4);
      break;
    case "tom-high":
      data = pitchedDrum(sampleRate, {
        start: 300,
        end: 210,
        sweep: 0.05,
        decay: 0.22,
        length: 0.7,
        noise: 0.15,
        seed: 6,
      });
      break;
    case "tom-mid":
      data = pitchedDrum(sampleRate, {
        start: 230,
        end: 155,
        sweep: 0.06,
        decay: 0.26,
        length: 0.8,
        noise: 0.15,
        seed: 7,
      });
      break;
    case "tom-floor":
      data = pitchedDrum(sampleRate, {
        start: 160,
        end: 100,
        sweep: 0.07,
        decay: 0.32,
        length: 1,
        noise: 0.15,
        seed: 8,
      });
      break;
    case "crash":
      data = metal(sampleRate, 2.4, 0.7, 3000, 1.12);
      mix(data, onePoleHighpass(noiseBurst(sampleRate, 2.4, 0.6, 9), sampleRate, 3500), 0.8);
      break;
    case "ride": {
      data = metal(sampleRate, 2, 0.6, 5000, 1.3);
      const bell = pitchedDrum(sampleRate, {
        start: 820,
        end: 800,
        sweep: 0.01,
        decay: 0.5,
        length: 2,
        noise: 0,
        seed: 10,
      });
      mix(data, bell, 0.25);
      break;
    }
    case "clap": {
      data = seconds(sampleRate, 0.4);
      const random = createRandom(11);
      for (let i = 0; i < data.length; i++) {
        const t = i / sampleRate;
        // Several fast bursts followed by a short tail, like hands clapping together.
        const bursts = [0, 0.01, 0.02].reduce(
          (sum, start) => sum + (t >= start ? Math.exp(-(t - start) / 0.006) : 0),
          0,
        );
        data[i] = (random() * 2 - 1) * (bursts * 0.6 + 0.5 * Math.exp(-t / 0.08));
      }
      onePoleHighpass(data, sampleRate, 900);
      onePoleLowpass(data, sampleRate, 5000);
      break;
    }
  }
  applyFades(data, sampleRate, 0.0005, 0.05);
  return { data: normalize(data, 0.9), sampleRate };
}
