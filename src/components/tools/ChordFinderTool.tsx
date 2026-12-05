"use client";

import { useMemo, useState } from "react";
import { CHORD_TYPES, ROOTS, buildChord, chordVoicing, parseRoot } from "@/lib/theory";
import { PianoKeyboard } from "@/components/instruments/PianoKeyboard";
import { InstrumentToolbar } from "@/components/instruments/InstrumentToolbar";
import { usePianoPlayback } from "./usePianoPlayback";

const INVERSION_NAMES = ["Root position", "1st inversion", "2nd inversion", "3rd inversion", "4th inversion"];

export function ChordFinderTool() {
  const [root, setRoot] = useState<string>("C");
  const [typeId, setTypeId] = useState("major");
  const [inversion, setInversion] = useState(0);
  const { playTogether, playInSequence, getPiano } = usePianoPlayback();
  const [highlight, setHighlight] = useState<number | null>(null);

  const chord = useMemo(() => buildChord(root, typeId), [root, typeId]);
  const rootMidi = 48 + parseRoot(root).pitchClass;
  const safeInversion = inversion % chord.notes.length;
  const voicing = useMemo(
    () => chordVoicing(rootMidi, chord.semitones, safeInversion),
    [rootMidi, chord, safeInversion],
  );
  const active = useMemo(() => new Set(highlight === null ? voicing : [voicing[highlight]]), [voicing, highlight]);
  const low = 48;
  const high = Math.max(83, Math.ceil((voicing[voicing.length - 1] + 1) / 12) * 12 - 1);

  return (
    <section aria-label="Piano chord finder" className="space-y-4">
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
          <span>Chord type</span>
          <select
            aria-label="Chord type"
            value={typeId}
            onChange={(event) => {
              setTypeId(event.target.value);
              setInversion(0);
            }}
            className="min-h-10 rounded-full border border-line bg-surface px-3"
          >
            {CHORD_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.symbol ? `${t.symbol} (${t.name})` : `Major (${t.name})`}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span>Voicing</span>
          <select
            aria-label="Voicing"
            value={safeInversion}
            onChange={(event) => setInversion(Number(event.target.value))}
            className="min-h-10 rounded-full border border-line bg-surface px-3"
          >
            {chord.notes.map((_, i) => (
              <option key={i} value={i}>
                {INVERSION_NAMES[i]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => playTogether(voicing)}
            className="min-h-10 rounded-full bg-accent px-5 font-medium text-accent-contrast hover:bg-accent-hover"
          >
            Play chord
          </button>
          <button
            type="button"
            onClick={() => playInSequence(voicing, 300, setHighlight)}
            className="min-h-10 rounded-full border border-line px-5 hover:bg-surface-2"
          >
            Arpeggio
          </button>
        </div>
      </div>

      <div className="rounded-card border border-line bg-surface p-5">
        <h2 className="text-2xl font-semibold" data-testid="chord-symbol">
          {chord.symbol}{" "}
          <span className="text-base font-normal text-muted">
            {root} {chord.type.name} chord
          </span>
        </h2>
        <dl className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
          <dt className="text-muted">Notes</dt>
          <dd className="font-medium" data-testid="chord-notes">
            {chord.notes.map((n) => n.name).join(" – ")}
          </dd>
          <dt className="text-muted">Formula</dt>
          <dd>{chord.intervals.join(" – ")}</dd>
        </dl>
      </div>

      <PianoKeyboard
        low={low}
        high={high}
        active={active}
        onPress={(midi, velocity) => getPiano()?.noteOn(midi, velocity)}
        onRelease={(midi) => getPiano()?.noteOff(midi)}
        label={(midi) => {
          const index = voicing.indexOf(midi);
          if (index < 0) return null;
          const pc = ((midi % 12) + 12) % 12;
          return chord.notes.find((n) => n.pitchClass === pc)?.name ?? null;
        }}
        ariaLabel={`Piano keyboard showing ${chord.symbol}`}
      />
    </section>
  );
}
