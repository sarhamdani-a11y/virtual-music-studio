"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAudioEngine } from "@/lib/audio/engine";
import { detectPitch, rms } from "@/lib/audio/dsp";
import { midiToFrequency, noteName } from "@/lib/audio/notes";
import { STANDARD_TUNING } from "@/lib/audio/render/guitar";
import {
  IN_TUNE_CENTS,
  ReadingSmoother,
  nearestGuitarString,
  readingFor,
  type TunerReading,
} from "@/lib/audio/tools/tuner";
import { InstrumentToolbar } from "@/components/instruments/InstrumentToolbar";

type MicState = "off" | "starting" | "listening" | "denied" | "unavailable" | "error";

const MIC_TEXT: Record<MicState, string> = {
  off: "The tuner listens through your microphone. Nothing is recorded or uploaded.",
  starting: "Asking for microphone access…",
  listening: "Listening. Play one string at a time.",
  denied: "Microphone access was blocked. Allow it in your browser's site settings, then try again.",
  unavailable: "No microphone was found, or this browser does not allow microphone access on this page.",
  error: "The microphone could not be started.",
};

export function TunerTool() {
  const [mic, setMic] = useState<MicState>("off");
  const [reading, setReading] = useState<TunerReading | null>(null);
  const [a4, setA4] = useState(440);
  const stream = useRef<MediaStream | null>(null);
  const frame = useRef(0);
  const a4Ref = useRef(a4);
  const tone = useRef<{ osc: OscillatorNode; gain: GainNode } | null>(null);
  const [playingString, setPlayingString] = useState<number | null>(null);

  useEffect(() => {
    a4Ref.current = a4;
  }, [a4]);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setMic("off");
    setReading(null);
  }, []);

  const stopTone = useCallback(() => {
    const current = tone.current;
    if (!current) return;
    const context = current.osc.context;
    current.gain.gain.setTargetAtTime(0, context.currentTime, 0.05);
    current.osc.stop(context.currentTime + 0.3);
    tone.current = null;
    setPlayingString(null);
  }, []);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      stream.current?.getTracks().forEach((t) => t.stop());
      tone.current?.osc.stop();
    },
    [],
  );

  const start = useCallback(async () => {
    const engine = getAudioEngine();
    const context = engine.ensure();
    if (!context || !navigator.mediaDevices?.getUserMedia) {
      setMic("unavailable");
      return;
    }
    setMic("starting");
    try {
      // Raw signal: echo cancellation and noise suppression distort pitch.
      stream.current = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      setMic(
        name === "NotAllowedError" || name === "SecurityError"
          ? "denied"
          : name === "NotFoundError"
            ? "unavailable"
            : "error",
      );
      return;
    }
    // The microphone goes to an analyser only, never to the speakers (no feedback).
    const source = context.createMediaStreamSource(stream.current);
    const analyser = context.createAnalyser();
    analyser.fftSize = 4096;
    source.connect(analyser);
    const buffer = new Float32Array(analyser.fftSize);
    const smoother = new ReadingSmoother();
    let last = 0;
    let silentSince = 0;

    const tick = (now: number) => {
      frame.current = requestAnimationFrame(tick);
      if (now - last < 50) return;
      last = now;
      analyser.getFloatTimeDomainData(buffer);
      const level = rms(buffer);
      const frequency =
        level > 0.01 ? detectPitch(buffer, context.sampleRate, { minFrequency: 60, maxFrequency: 1200 }) : null;
      if (frequency) {
        silentSince = now;
        setReading(readingFor(smoother.push(frequency), a4Ref.current));
      } else if (now - silentSince > 1500) {
        smoother.reset();
        setReading(null);
      }
    };
    frame.current = requestAnimationFrame(tick);
    setMic("listening");
  }, []);

  const playReference = useCallback(
    (string: number) => {
      stopTone();
      if (playingString === string) return;
      const engine = getAudioEngine();
      const context = engine.ensure();
      if (!context) return;
      const osc = context.createOscillator();
      // A mellow tone with a few harmonics, easier to match by ear than a pure sine.
      osc.setPeriodicWave(
        context.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.4, 0.2, 0.1])),
      );
      osc.frequency.value = midiToFrequency(STANDARD_TUNING[string], a4);
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, context.currentTime);
      gain.gain.linearRampToValueAtTime(0.3, context.currentTime + 0.05);
      osc.connect(gain).connect(engine.input);
      osc.start();
      tone.current = { osc, gain };
      setPlayingString(string);
    },
    [a4, playingString, stopTone],
  );

  const cents = reading ? Math.max(-50, Math.min(50, reading.cents)) : 0;
  const inTune = reading !== null && Math.abs(reading.cents) <= IN_TUNE_CENTS;
  const targetString = reading ? nearestGuitarString(reading.frequency, a4) : null;

  return (
    <section aria-label="Guitar tuner" className="space-y-4">
      <InstrumentToolbar>
        <label className="flex items-center gap-2">
          <span>A4 =</span>
          <select
            value={a4}
            onChange={(event) => setA4(Number(event.target.value))}
            className="min-h-9 rounded-full border border-line bg-surface px-3"
          >
            {[432, 435, 438, 440, 442, 444].map((f) => (
              <option key={f} value={f}>
                {f} Hz
              </option>
            ))}
          </select>
        </label>
      </InstrumentToolbar>

      <div className="rounded-card border border-line bg-surface p-6 text-center">
        <p className="text-sm text-muted" role="status" data-testid="mic-status" data-state={mic}>
          {MIC_TEXT[mic]}
        </p>
        <div className="mt-6" aria-live="polite">
          <p className={`text-7xl font-semibold ${inTune ? "text-success" : ""}`} data-testid="tuner-note">
            {reading ? reading.name : "–"}
          </p>
          <p className="mt-2 tabular-nums text-muted">
            {reading
              ? `${reading.frequency.toFixed(1)} Hz · ${reading.cents > 0 ? "+" : ""}${reading.cents.toFixed(0)} cents · ${
                  inTune ? "in tune" : reading.cents < 0 ? "flat, tighten" : "sharp, loosen"
                }`
              : "Play a string"}
          </p>
        </div>
        <div className="relative mx-auto mt-6 h-10 max-w-md" aria-hidden="true">
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-surface-2" />
          <div className="absolute top-0 left-1/2 h-full w-0.5 -translate-x-1/2 bg-success" />
          <div
            className={`absolute top-1 h-8 w-1.5 -translate-x-1/2 rounded-full transition-[left] duration-100 ${
              reading ? (inTune ? "bg-success" : "bg-accent") : "bg-line"
            }`}
            style={{ left: `${50 + cents}%` }}
          />
          <span className="absolute -bottom-5 left-0 text-xs text-muted">−50</span>
          <span className="absolute right-0 -bottom-5 text-xs text-muted">+50</span>
        </div>
        <div className="mt-10">
          {mic === "listening" ? (
            <button
              type="button"
              onClick={stop}
              className="min-h-12 rounded-full border border-line px-6 hover:bg-surface-2"
            >
              Stop listening
            </button>
          ) : (
            <button
              type="button"
              onClick={start}
              disabled={mic === "starting"}
              className="min-h-12 rounded-full bg-accent px-6 font-medium text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
            >
              Start tuner (use microphone)
            </button>
          )}
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-medium">Standard tuning: tap a string to hear its reference note</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STANDARD_TUNING.map((midi, string) => (
            <button
              key={midi}
              type="button"
              aria-pressed={playingString === string}
              data-string={string}
              onClick={() => playReference(string)}
              className={`min-h-14 rounded-card border text-sm ${
                playingString === string
                  ? "border-accent bg-accent text-accent-contrast"
                  : targetString === string
                    ? "border-accent bg-accent-soft"
                    : "border-line bg-surface hover:bg-surface-2"
              }`}
            >
              <span className="block font-semibold">{noteName(midi)}</span>
              <span className="text-xs opacity-80">String {6 - string}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
