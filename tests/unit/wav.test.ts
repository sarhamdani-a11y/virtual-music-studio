import { describe, expect, it } from "vitest";
import { decodeWav, encodeWavBytes, floatToInt16 } from "@/lib/audio/wav";

describe("WAV encoding", () => {
  it("writes a valid 16-bit stereo header and round-trips samples", () => {
    const left = new Int16Array([0, 16384, -16384, 32767]);
    const right = new Int16Array([1, 2, 3, -32768]);
    const bytes = encodeWavBytes([left, right], 48000);
    expect(bytes.byteLength).toBe(44 + 4 * 2 * 2);
    const view = new DataView(bytes);
    expect(view.getUint16(22, true)).toBe(2);
    expect(view.getUint32(24, true)).toBe(48000);
    expect(view.getUint32(28, true)).toBe(48000 * 4);
    const decoded = decodeWav(bytes);
    expect(decoded.sampleRate).toBe(48000);
    expect(Array.from(decoded.channels[0]).map((v) => Math.round(v * 0x8000))).toEqual([0, 16384, -16384, 32767]);
    expect(Math.round(decoded.channels[1][3] * 0x8000)).toBe(-32768);
  });

  it("clips out-of-range floats when converting", () => {
    const out = new Int16Array(4);
    floatToInt16(new Float32Array([2, -2, 0.5, 0]), out);
    expect(Array.from(out)).toEqual([32767, -32768, 16384, 0]);
  });

  it("rejects mismatched channels and non-WAV data", () => {
    expect(() => encodeWavBytes([new Int16Array(2), new Int16Array(3)], 44100)).toThrow(RangeError);
    expect(() => encodeWavBytes([], 44100)).toThrow(RangeError);
    expect(() => decodeWav(new ArrayBuffer(44))).toThrow(SyntaxError);
  });
});
