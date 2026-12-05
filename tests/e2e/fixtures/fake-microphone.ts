import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

/**
 * Writes a WAV file of a steady tone for Chromium's fake microphone
 * (--use-file-for-fake-audio-capture), so the tuner can be tested end to end.
 * A2 (110 Hz, the guitar's 5th string) with a few harmonics, like a plucked string.
 */
export function writeToneWav(path: string, frequency = 110, seconds = 2, sampleRate = 48000): string {
  const samples = Math.floor(seconds * sampleRate);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples * 2, 40);
  // Whole number of periods so the looping file has no click.
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    const v =
      0.6 * Math.sin(2 * Math.PI * frequency * t) +
      0.25 * Math.sin(2 * Math.PI * 2 * frequency * t) +
      0.1 * Math.sin(2 * Math.PI * 3 * frequency * t);
    buffer.writeInt16LE(Math.round(v * 0.8 * 32767), 44 + i * 2);
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, buffer);
  return path;
}
