import { encodeWav, floatToInt16 } from "./wav";

/** Longest recording kept in memory (stereo 16-bit at 48 kHz is about 11.5 MB per minute). */
export const MAX_RECORDING_SECONDS = 10 * 60;

export interface Recording {
  blob: Blob;
  url: string;
  seconds: number;
  sampleRate: number;
}

/**
 * Records the engine's master output (after volume, reverb and limiter) into
 * memory as 16-bit PCM, using an AudioWorklet so capture never blocks audio.
 * Nothing leaves the device: the WAV is built locally as a Blob.
 */
export class MasterRecorder {
  private node: AudioWorkletNode | null = null;
  private chunks: { left: Int16Array; right: Int16Array }[] = [];
  private frames = 0;
  private recording = false;
  private onLimit: (() => void) | null = null;

  constructor(
    private readonly context: AudioContext,
    private readonly source: AudioNode,
  ) {}

  static isSupported(context: AudioContext | null): boolean {
    return Boolean(context && "audioWorklet" in context && typeof AudioWorkletNode === "function");
  }

  get seconds(): number {
    return this.frames / this.context.sampleRate;
  }

  get isRecording(): boolean {
    return this.recording;
  }

  async start(onLimit?: () => void): Promise<void> {
    if (this.recording) return;
    if (!this.node) {
      await this.context.audioWorklet.addModule("/worklets/recorder-worklet.js");
      this.node = new AudioWorkletNode(this.context, "recorder-processor", {
        numberOfInputs: 1,
        numberOfOutputs: 0,
        channelCount: 2,
        channelCountMode: "explicit",
      });
      this.node.port.onmessage = (event: MessageEvent) => this.receive(event.data);
      this.source.connect(this.node);
    }
    this.chunks = [];
    this.frames = 0;
    this.onLimit = onLimit ?? null;
    this.recording = true;
    this.node.port.postMessage("start");
  }

  /** Stops and returns the recording, or null if nothing was captured. */
  async stop(): Promise<Recording | null> {
    if (!this.recording || !this.node) return null;
    this.recording = false;
    const node = this.node;
    // Wait for the worklet to confirm, so the last blocks are included.
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, 500);
      const previous = node.port.onmessage;
      node.port.onmessage = (event: MessageEvent) => {
        if (event.data?.type === "stopped") {
          clearTimeout(timeout);
          node.port.onmessage = previous;
          resolve();
        } else {
          previous?.call(node.port, event);
        }
      };
      node.port.postMessage("stop");
    });
    if (this.frames === 0) return null;

    const left = new Int16Array(this.frames);
    const right = new Int16Array(this.frames);
    let offset = 0;
    for (const chunk of this.chunks) {
      left.set(chunk.left, offset);
      right.set(chunk.right, offset);
      offset += chunk.left.length;
    }
    this.chunks = [];
    const blob = encodeWav([left, right], this.context.sampleRate);
    return { blob, url: URL.createObjectURL(blob), seconds: this.seconds, sampleRate: this.context.sampleRate };
  }

  dispose(): void {
    this.recording = false;
    this.chunks = [];
    if (this.node) {
      this.node.port.onmessage = null;
      try {
        this.source.disconnect(this.node);
      } catch {
        // Already disconnected.
      }
      this.node = null;
    }
  }

  private receive(message: { type: string; left?: Float32Array; right?: Float32Array }): void {
    if (message.type !== "data" || !this.recording || !message.left || !message.right) return;
    const left = new Int16Array(message.left.length);
    const right = new Int16Array(message.right.length);
    floatToInt16(message.left, left);
    floatToInt16(message.right, right);
    this.chunks.push({ left, right });
    this.frames += left.length;
    if (this.seconds >= MAX_RECORDING_SECONDS) {
      this.recording = false;
      this.onLimit?.();
    }
  }
}
