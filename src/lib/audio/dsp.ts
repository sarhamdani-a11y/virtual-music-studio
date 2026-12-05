/**
 * Small DSP helpers that work on plain Float32Arrays. They run in the browser
 * and in Node, so the sound renderers can be verified in unit tests.
 */

/** Deterministic PRNG (mulberry32) so rendered sounds are identical on every device. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function peak(data: Float32Array, start = 0, end = data.length): number {
  let max = 0;
  for (let i = start; i < end; i++) {
    const v = Math.abs(data[i]);
    if (v > max) max = v;
  }
  return max;
}

export function rms(data: Float32Array, start = 0, end = data.length): number {
  if (end <= start) return 0;
  let sum = 0;
  for (let i = start; i < end; i++) sum += data[i] * data[i];
  return Math.sqrt(sum / (end - start));
}

/** Scales `data` in place so its peak equals `target`. Silent input is left unchanged. */
export function normalize(data: Float32Array, target = 0.9): Float32Array {
  const max = peak(data);
  if (max > 0) {
    const gain = target / max;
    for (let i = 0; i < data.length; i++) data[i] *= gain;
  }
  return data;
}

/** Short linear fades at both ends to remove clicks. */
export function applyFades(data: Float32Array, sampleRate: number, fadeIn = 0.002, fadeOut = 0.02): Float32Array {
  const inLen = Math.min(data.length, Math.floor(fadeIn * sampleRate));
  for (let i = 0; i < inLen; i++) data[i] *= i / inLen;
  const outLen = Math.min(data.length, Math.floor(fadeOut * sampleRate));
  for (let i = 0; i < outLen; i++) data[data.length - 1 - i] *= i / outLen;
  return data;
}

/** One-pole low-pass filter in place. `cutoff` in Hz. */
export function onePoleLowpass(data: Float32Array, sampleRate: number, cutoff: number): Float32Array {
  const a = Math.exp((-2 * Math.PI * cutoff) / sampleRate);
  let y = 0;
  for (let i = 0; i < data.length; i++) {
    y = (1 - a) * data[i] + a * y;
    data[i] = y;
  }
  return data;
}

/** One-pole high-pass filter in place. `cutoff` in Hz. */
export function onePoleHighpass(data: Float32Array, sampleRate: number, cutoff: number): Float32Array {
  const a = Math.exp((-2 * Math.PI * cutoff) / sampleRate);
  let prevX = 0;
  let y = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    y = a * (y + x - prevX);
    prevX = x;
    data[i] = y;
  }
  return data;
}

/**
 * Fundamental frequency estimate using the YIN difference function
 * (de Cheveigné and Kawahara, 2002). Returns null for unpitched or silent input.
 */
export function detectPitch(
  data: Float32Array,
  sampleRate: number,
  { minFrequency = 50, maxFrequency = 2500, threshold = 0.15 } = {},
): number | null {
  const maxLag = Math.min(Math.floor(sampleRate / minFrequency), Math.floor(data.length / 2));
  const minLag = Math.max(2, Math.floor(sampleRate / maxFrequency));
  if (maxLag <= minLag || rms(data) < 1e-4) return null;

  const window = data.length - maxLag;
  const diff = new Float32Array(maxLag + 1);
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < window; i++) {
      const d = data[i] - data[i + lag];
      sum += d * d;
    }
    diff[lag] = sum;
  }

  // Cumulative mean normalised difference.
  const cmnd = new Float32Array(maxLag + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    running += diff[lag];
    cmnd[lag] = running === 0 ? 1 : (diff[lag] * lag) / running;
  }

  let tau = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (cmnd[lag] < threshold) {
      while (lag + 1 <= maxLag && cmnd[lag + 1] < cmnd[lag]) lag++;
      tau = lag;
      break;
    }
  }
  if (tau < 0) return null;

  // Parabolic interpolation around the minimum for sub-sample accuracy.
  const prev = cmnd[tau - 1] ?? cmnd[tau];
  const next = cmnd[tau + 1] ?? cmnd[tau];
  const denominator = 2 * (2 * cmnd[tau] - prev - next);
  const shift = denominator === 0 ? 0 : (next - prev) / denominator;
  return sampleRate / (tau + shift);
}

/**
 * Finds the frequency of the strongest spectral peak within ±`searchCents` of
 * `expected`, using a Hann-windowed DFT evaluated in 0.5-cent steps. Used to
 * read the fundamental of inharmonic tones (piano) the way a strobe tuner does.
 */
export function spectralPeakNear(data: Float32Array, sampleRate: number, expected: number, searchCents = 60): number {
  const n = data.length;
  const windowed = new Float32Array(n);
  for (let i = 0; i < n; i++) windowed[i] = data[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));

  let bestFrequency = expected;
  let bestPower = -1;
  for (let cents = -searchCents; cents <= searchCents; cents += 0.5) {
    const frequency = expected * Math.pow(2, cents / 1200);
    const step = (2 * Math.PI * frequency) / sampleRate;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      re += windowed[i] * Math.cos(step * i);
      im -= windowed[i] * Math.sin(step * i);
    }
    const power = re * re + im * im;
    if (power > bestPower) {
      bestPower = power;
      bestFrequency = frequency;
    }
  }
  return bestFrequency;
}
