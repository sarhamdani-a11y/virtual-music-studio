/**
 * 16-bit PCM WAV encoding. Pure function, unit-tested.
 * Samples outside -1..1 are clipped (the engine's limiter keeps them inside).
 */
export function encodeWav(channels: readonly Int16Array[], sampleRate: number): Blob {
  return new Blob([encodeWavBytes(channels, sampleRate)], { type: "audio/wav" });
}

export function encodeWavBytes(channels: readonly Int16Array[], sampleRate: number): ArrayBuffer {
  if (channels.length === 0) throw new RangeError("encodeWav needs at least one channel");
  const frames = channels[0].length;
  if (channels.some((c) => c.length !== frames)) throw new RangeError("All channels must have the same length");
  const channelCount = channels.length;
  const dataBytes = frames * channelCount * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  ascii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channelCount, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channelCount * 2, true);
  view.setUint16(32, channelCount * 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channelCount; c++) {
      view.setInt16(offset, channels[c][i], true);
      offset += 2;
    }
  }
  return buffer;
}

/** Converts float samples (-1..1) to 16-bit integers, clipping out-of-range values. */
export function floatToInt16(input: Float32Array, output: Int16Array, outputOffset = 0): void {
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output[outputOffset + i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
}

/** Reads back a 16-bit PCM WAV (used by tests to verify recordings). */
export function decodeWav(bytes: ArrayBuffer): { sampleRate: number; channels: Float32Array[] } {
  const view = new DataView(bytes);
  const text = (offset: number, length: number) =>
    String.fromCharCode(...Array.from({ length }, (_, i) => view.getUint8(offset + i)));
  if (text(0, 4) !== "RIFF" || text(8, 4) !== "WAVE") throw new SyntaxError("Not a WAV file");
  const channelCount = view.getUint16(22, true);
  const sampleRate = view.getUint32(24, true);
  if (view.getUint16(34, true) !== 16) throw new SyntaxError("Only 16-bit PCM is supported");
  const dataBytes = view.getUint32(40, true);
  const frames = dataBytes / (2 * channelCount);
  const channels = Array.from({ length: channelCount }, () => new Float32Array(frames));
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channelCount; c++) {
      channels[c][i] = view.getInt16(offset, true) / 0x8000;
      offset += 2;
    }
  }
  return { sampleRate, channels };
}
