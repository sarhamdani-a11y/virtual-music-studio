/**
 * Audio worklet that copies its input to the main thread in blocks.
 * Loaded by src/lib/audio/recorder.ts with audioWorklet.addModule("/worklets/recorder-worklet.js").
 * Plain JavaScript because worklet modules are served as-is from /public.
 */
class RecorderProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.recording = false;
    this.port.onmessage = (event) => {
      if (event.data === "start") this.recording = true;
      if (event.data === "stop") {
        this.recording = false;
        this.port.postMessage({ type: "stopped" });
      }
    };
  }

  process(inputs) {
    const input = inputs[0];
    if (this.recording && input && input.length > 0) {
      // Copy: the engine reuses these buffers after process() returns.
      const left = input[0].slice();
      const right = (input[1] || input[0]).slice();
      this.port.postMessage({ type: "data", left, right }, [left.buffer, right.buffer]);
    }
    return true;
  }
}

registerProcessor("recorder-processor", RecorderProcessor);
