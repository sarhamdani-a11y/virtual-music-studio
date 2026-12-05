"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAudioEngine } from "@/lib/audio/engine";
import { shouldIgnoreKeyEvent } from "@/lib/audio/input/keyboard-map";
import {
  MAX_BPM,
  MIN_BPM,
  Metronome,
  TIME_SIGNATURES,
  barPattern,
  clampBpm,
  tapTempo,
  type ClickLevel,
  type Subdivision,
} from "@/lib/audio/tools/metronome";
import { InstrumentToolbar } from "@/components/instruments/InstrumentToolbar";

const SUBDIVISIONS: { value: Subdivision; label: string }[] = [
  { value: 1, label: "Beats only" },
  { value: 2, label: "Eighths (2 per beat)" },
  { value: 3, label: "Triplets (3 per beat)" },
  { value: 4, label: "Sixteenths (4 per beat)" },
];

const TEMPO_MARKS: [number, string][] = [
  [60, "Largo"],
  [76, "Adagio"],
  [108, "Andante"],
  [120, "Moderato"],
  [168, "Allegro"],
  [200, "Presto"],
  [Infinity, "Prestissimo"],
];

function tempoMark(bpm: number): string {
  return TEMPO_MARKS.find(([max]) => bpm < max)![1];
}

export function MetronomeTool() {
  const [bpm, setBpm] = useState(100);
  const [signatureId, setSignatureId] = useState("4/4");
  const [subdivision, setSubdivision] = useState<Subdivision>(1);
  const [running, setRunning] = useState(false);
  const [current, setCurrent] = useState<{ index: number; level: ClickLevel } | null>(null);
  const metronome = useRef<Metronome | null>(null);
  const taps = useRef<number[]>([]);

  const signature = TIME_SIGNATURES.find((s) => s.id === signatureId)!;
  const pattern = barPattern(signature, subdivision);

  useEffect(() => {
    metronome.current?.update({ bpm, signature, subdivision });
  }, [bpm, signature, subdivision]);

  useEffect(() => () => metronome.current?.dispose(), []);

  const toggle = useCallback(() => {
    if (metronome.current?.running) {
      metronome.current.stop();
      setRunning(false);
      setCurrent(null);
      return;
    }
    const engine = getAudioEngine();
    const context = engine.ensure();
    if (!context) return;
    metronome.current ??= new Metronome(context, engine.input, {
      bpm,
      signature,
      subdivision,
      onClick: (index, level) => setCurrent({ index, level }),
    });
    metronome.current.update({ bpm, signature, subdivision });
    metronome.current.start();
    setRunning(true);
  }, [bpm, signature, subdivision]);

  const tap = useCallback(() => {
    const now = performance.now();
    taps.current = [...taps.current.slice(-7), now];
    const tempo = tapTempo(taps.current);
    if (tempo) setBpm(tempo);
  }, []);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat || shouldIgnoreKeyEvent(event)) return;
      if (event.code === "Space") {
        event.preventDefault();
        toggle();
      } else if (event.code === "KeyT") {
        tap();
      } else if (event.code === "ArrowUp" || event.code === "ArrowDown") {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        setBpm((b) => clampBpm(b + (event.code === "ArrowUp" ? step : -step)));
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [tap, toggle]);

  return (
    <section aria-label="Metronome" className="space-y-4">
      <InstrumentToolbar />
      <div className="rounded-card border border-line bg-surface p-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-muted">Tempo</p>
            <p className="text-6xl font-semibold tabular-nums" data-testid="bpm">
              {bpm}
              <span className="ml-2 text-lg font-normal text-muted">BPM</span>
            </p>
            <p className="text-sm text-muted">{tempoMark(bpm)}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggle}
              aria-pressed={running}
              className="min-h-12 min-w-32 rounded-full bg-accent px-6 font-medium text-accent-contrast hover:bg-accent-hover"
            >
              {running ? "Stop" : "Start"} (Space)
            </button>
            <button
              type="button"
              onClick={tap}
              className="min-h-12 rounded-full border border-line bg-surface px-6 font-medium hover:bg-surface-2"
            >
              Tap tempo (T)
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            aria-label="Slower"
            onClick={() => setBpm((b) => clampBpm(b - 1))}
            className="h-11 w-11 rounded-full border border-line text-xl hover:bg-surface-2"
          >
            −
          </button>
          <input
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            aria-label="Tempo in beats per minute"
            onChange={(event) => setBpm(clampBpm(Number(event.target.value)))}
            className="flex-1 accent-[var(--accent)]"
          />
          <button
            type="button"
            aria-label="Faster"
            onClick={() => setBpm((b) => clampBpm(b + 1))}
            className="h-11 w-11 rounded-full border border-line text-xl hover:bg-surface-2"
          >
            +
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2">
            <span>Time signature</span>
            <select
              value={signatureId}
              onChange={(event) => setSignatureId(event.target.value)}
              className="min-h-9 rounded-full border border-line bg-surface px-3"
            >
              {TIME_SIGNATURES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span>Subdivision</span>
            <select
              value={subdivision}
              onChange={(event) => setSubdivision(Number(event.target.value) as Subdivision)}
              className="min-h-9 rounded-full border border-line bg-surface px-3"
            >
              {SUBDIVISIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ol className="mt-6 flex flex-wrap items-center gap-2" aria-label="Beats in the bar" data-testid="beats">
          {pattern.map((level, index) => {
            const active = current?.index === index;
            const size = level === "sub" ? "h-3 w-3" : "h-8 w-8";
            return (
              <li
                key={index}
                data-active={active || undefined}
                aria-current={active ? "step" : undefined}
                className={`${size} rounded-full border-2 transition-colors duration-75 ${
                  active ? "border-accent bg-accent" : level === "accent" ? "border-accent" : "border-line"
                }`}
              >
                <span className="sr-only">
                  {level === "sub"
                    ? "subdivision"
                    : `beat ${pattern.slice(0, index + 1).filter((l) => l !== "sub").length}`}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
