"use client";

import { useMemo, useState } from "react";
import { ROOTS, SCALE_TYPES, buildScale, parseRoot } from "@/lib/theory";
import { PianoKeyboard } from "@/components/instruments/PianoKeyboard";
import { InstrumentToolbar } from "@/components/instruments/InstrumentToolbar";
import { usePianoPlayback } from "./usePianoPlayback";

export function ScaleFinderTool() {
  const [root, setRoot] = useState<string>("C");
  const [typeId, setTypeId] = useState("major");
  const [step, setStep] = useState<number | null>(null);
  const { playInSequence, getPiano } = usePianoPlayback();

  const scale = useMemo(() => buildScale(root, typeId), [root, typeId]);
  const rootMidi = 48 + parseRoot(root).pitchClass;
  const ascending = useMemo(() => [...scale.semitones.map((s) => rootMidi + s), rootMidi + 12], [scale, rootMidi]);
  const scalePitchClasses = useMemo(() => new Set(scale.notes.map((n) => n.pitchClass)), [scale]);
  const low = 48;
  const high = rootMidi + 24 > 83 ? 95 : 83;
  const active = useMemo(() => {
    if (step !== null) return new Set([ascending[step]]);
    const set = new Set<number>();
    for (let midi = low; midi <= high; midi++) if (scalePitchClasses.has(((midi % 12) + 12) % 12)) set.add(midi);
    return set;
  }, [ascending, high, scalePitchClasses, step]);

  return (
    <section aria-label="Scale finder" className="space-y-4">
      <InstrumentToolbar />
      <div className="flex flex-wrap items-end gap-4 rounded-card border border-line bg-surface p-4 text-sm">
        <label className="flex flex-col gap-1">
          <span>Root</span>
          <select
            aria-label="Root note"
            value={root}
            onChange={(event) => setRoot(event.target.value)}
            className="min-h-10 rounded-full border border-line bg-surface px-3"
          >
            {ROOTS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span>Scale</span>
          <select
            aria-label="Scale type"
            value={typeId}
            onChange={(event) => setTypeId(event.target.value)}
            className="min-h-10 rounded-full border border-line bg-surface px-3"
          >
            {SCALE_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => playInSequence(ascending, 280, setStep)}
            className="min-h-10 rounded-full bg-accent px-5 font-medium text-accent-contrast hover:bg-accent-hover"
          >
            Play up
          </button>
          <button
            type="button"
            onClick={() =>
              playInSequence([...ascending].reverse(), 280, (i) =>
                setStep(i === null ? null : ascending.length - 1 - i),
              )
            }
            className="min-h-10 rounded-full border border-line px-5 hover:bg-surface-2"
          >
            Play down
          </button>
        </div>
      </div>

      <div className="rounded-card border border-line bg-surface p-5">
        <h2 className="text-2xl font-semibold" data-testid="scale-title">
          {root} {scale.type.name.replace(/ \(.*\)$/, "").toLowerCase()} scale
        </h2>
        <p className="mt-1 text-sm text-muted">{scale.type.description}</p>
        <dl className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
          <dt className="text-muted">Notes</dt>
          <dd className="font-medium" data-testid="scale-notes">
            {scale.notes.map((n) => n.name).join(" – ")}
          </dd>
          <dt className="text-muted">Formula</dt>
          <dd>{scale.intervals.join(" – ")}</dd>
          <dt className="text-muted">Steps</dt>
          <dd>
            {ascending
              .slice(1)
              .map((m, i) => {
                const gap = m - ascending[i];
                return gap === 1 ? "H" : gap === 2 ? "W" : gap === 3 ? "W+H" : `${gap}`;
              })
              .join(" – ")}{" "}
            <span className="text-muted">(W = whole step, H = half step)</span>
          </dd>
        </dl>
      </div>

      <PianoKeyboard
        low={low}
        high={high}
        active={active}
        onPress={(midi, velocity) => getPiano()?.noteOn(midi, velocity)}
        onRelease={(midi) => getPiano()?.noteOff(midi)}
        label={(midi) => {
          const pc = ((midi % 12) + 12) % 12;
          return scalePitchClasses.has(pc) ? (scale.notes.find((n) => n.pitchClass === pc)?.name ?? null) : null;
        }}
        ariaLabel={`Piano keyboard showing the ${root} ${scale.type.name} scale`}
      />
    </section>
  );
}
