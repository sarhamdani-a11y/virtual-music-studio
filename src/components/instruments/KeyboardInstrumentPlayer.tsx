"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KEYBOARD_INSTRUMENTS, type KeyboardInstrumentId } from "@/lib/audio/instruments";
import { SustainedInstrument } from "@/lib/audio/instruments/sustained";
import { keyHints, midiForCode, shouldIgnoreKeyEvent } from "@/lib/audio/input/keyboard-map";
import { SHARP_NAMES, noteName, pitchClass, sargamName } from "@/lib/audio/notes";
import { getAudioEngine } from "@/lib/audio/engine";
import { InstrumentToolbar, ToggleButton } from "./InstrumentToolbar";
import { MidiConnect } from "./MidiConnect";
import { PianoKeyboard } from "./PianoKeyboard";
import { useLazyInstrument } from "./useAudioEngine";

type LabelMode = "notes" | "keys" | "sargam" | "none";

const MIN_WHITE_KEY_PX = 34;

/**
 * Player for every keyboard-played instrument (piano, flute, violin, harmonium).
 * Input sources (pointer, computer keyboard, MIDI) are merged into one set of
 * active notes; each source keeps its own count so they never cancel each other.
 */
export function KeyboardInstrumentPlayer({ instrument: id }: { instrument: KeyboardInstrumentId }) {
  const spec = KEYBOARD_INSTRUMENTS[id];
  const isHarmonium = id === "harmonium";
  const getInstrument = useLazyInstrument(spec.create);
  const getDrone = useLazyInstrument(
    useCallback(
      (engine: ReturnType<typeof getAudioEngine>, output: AudioNode) =>
        new SustainedInstrument(engine, output, {
          spectrum: "harmonium",
          low: 24,
          high: 84,
          attack: 0.4,
          release: 0.4,
          unison: [-3, 3],
          brightness: 10,
          maxVoices: 4,
          gain: 0.12,
        }),
      [],
    ),
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const [octaves, setOctaves] = useState(id === "piano" ? 3 : 2);
  const [start, setStart] = useState(spec.defaultStart);
  const [labels, setLabels] = useState<LabelMode>(isHarmonium ? "sargam" : "notes");
  const [showHints, setShowHints] = useState(true);
  const [sustain, setSustain] = useState(false);
  const [saPitchClass, setSaPitchClass] = useState(0);
  const [drone, setDrone] = useState(false);
  const counts = useRef(new Map<number, number>());
  const [active, setActive] = useState<ReadonlySet<number>>(new Set());
  const prewarmed = useRef(false);

  // Fit as many octaves as the width allows (at least one, at most the instrument's range).
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const maxOctaves = Math.max(1, Math.floor((spec.high - spec.low) / 12));
    const observer = new ResizeObserver(([entry]) => {
      const fit = Math.floor(entry.contentRect.width / (MIN_WHITE_KEY_PX * 7));
      setOctaves(Math.min(maxOctaves, Math.max(1, fit)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [spec.high, spec.low]);

  // The visible range is whole octaves starting on C, kept inside the playable range.
  const visibleLow = Math.max(spec.low - pitchClass(spec.low), Math.min(start, spec.high - octaves * 12));
  const alignedLow = visibleLow - pitchClass(visibleLow);
  const visibleHigh = Math.min(alignedLow + octaves * 12, spec.high + ((12 - pitchClass(spec.high)) % 12));

  const updateActive = (midi: number, delta: number) => {
    const next = (counts.current.get(midi) ?? 0) + delta;
    if (next <= 0) counts.current.delete(midi);
    else counts.current.set(midi, next);
    setActive(new Set(counts.current.keys()));
  };

  const prewarm = () => {
    if (prewarmed.current) return;
    prewarmed.current = true;
    getInstrument()?.prewarm?.();
  };

  const noteOn = (midi: number, velocity: number) => {
    if (midi < spec.low || midi > spec.high) return;
    const instrument = getInstrument();
    prewarm();
    instrument?.noteOn(midi, velocity);
    updateActive(midi, 1);
  };

  const noteOff = (midi: number) => {
    if (!counts.current.has(midi)) return;
    getInstrument()?.noteOff(midi);
    updateActive(midi, -1);
  };

  // Latest handlers for listeners registered once.
  const handlers = useRef({ noteOn, noteOff });
  useEffect(() => {
    handlers.current = { noteOn, noteOff };
  });

  const setPedal = useCallback(
    (on: boolean) => {
      if (!spec.supportsSustainPedal) return;
      setSustain(on);
      getInstrument()?.setSustain(on);
    },
    [getInstrument, spec.supportsSustainPedal],
  );

  // Computer keyboard: two octaves from the first visible C.
  const keyBase = alignedLow;
  const pressedCodes = useRef(new Map<string, number>());
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (shouldIgnoreKeyEvent(event)) return;
      if (event.code === "Space" && spec.supportsSustainPedal) {
        event.preventDefault();
        if (!event.repeat) setPedal(true);
        return;
      }
      if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
        event.preventDefault();
        setStart((s) => s + (event.code === "ArrowLeft" ? -12 : 12));
        return;
      }
      const midi = midiForCode(event.code, keyBase);
      if (midi === null) return;
      event.preventDefault();
      if (event.repeat || pressedCodes.current.has(event.code)) return;
      pressedCodes.current.set(event.code, midi);
      handlers.current.noteOn(midi, 0.8);
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === "Space" && spec.supportsSustainPedal) {
        setPedal(false);
        return;
      }
      const midi = pressedCodes.current.get(event.code);
      if (midi === undefined) return;
      pressedCodes.current.delete(event.code);
      handlers.current.noteOff(midi);
    };
    const releaseAll = () => {
      for (const midi of pressedCodes.current.values()) handlers.current.noteOff(midi);
      pressedCodes.current.clear();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", releaseAll);
      releaseAll();
    };
  }, [keyBase, setPedal, spec.supportsSustainPedal]);

  // Harmonium drone: Sa and the Pa below it, held continuously.
  const saMidi = 48 + saPitchClass;
  useEffect(() => {
    if (!drone) return;
    const instrument = getDrone();
    if (!instrument) return;
    const notes = [saMidi - 12, saMidi - 5];
    for (const midi of notes) instrument.noteOn(midi, 0.7);
    return () => {
      for (const midi of notes) instrument.noteOff(midi);
    };
  }, [drone, saMidi, getDrone]);

  const hints = useMemo(() => keyHints(keyBase), [keyBase]);
  const label = (midi: number): string | null => {
    switch (labels) {
      case "notes":
        return pitchClass(midi) === 0 || octaves <= 2 ? noteName(midi, { octave: pitchClass(midi) === 0 }) : null;
      case "sargam":
        return sargamName(midi, saMidi);
      case "keys":
      case "none":
        return null;
    }
  };

  const canShiftDown = alignedLow > spec.low - pitchClass(spec.low);
  const canShiftUp = visibleHigh < spec.high;

  return (
    <section aria-label={`${spec.id} player`} className="space-y-3" onPointerEnter={prewarm} onFocus={prewarm}>
      <InstrumentToolbar recordAs={spec.id}>
        <label className="flex items-center gap-2">
          <span>Labels</span>
          <select
            value={labels}
            onChange={(event) => setLabels(event.target.value as LabelMode)}
            className="min-h-9 rounded-full border border-line bg-surface px-3"
          >
            <option value="notes">Note names</option>
            {isHarmonium ? <option value="sargam">Sargam (Sa Re Ga)</option> : null}
            <option value="keys">Keyboard keys only</option>
            <option value="none">None</option>
          </select>
        </label>
        <ToggleButton pressed={showHints} onToggle={() => setShowHints((v) => !v)}>
          Key hints
        </ToggleButton>
        {spec.supportsSustainPedal ? (
          <ToggleButton
            pressed={sustain}
            onToggle={() => setPedal(!sustain)}
            title="Hold Space for the sustain pedal, or click to latch it"
          >
            Sustain (Space)
          </ToggleButton>
        ) : null}
        {isHarmonium ? (
          <>
            <label className="flex items-center gap-2">
              <span>Sa</span>
              <select
                aria-label="Sa (tonic)"
                value={saPitchClass}
                onChange={(event) => setSaPitchClass(Number(event.target.value))}
                className="min-h-9 rounded-full border border-line bg-surface px-3"
              >
                {SHARP_NAMES.map((name, index) => (
                  <option key={name} value={index}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <ToggleButton
              pressed={drone}
              onToggle={() => {
                getAudioEngine().ensure();
                setDrone((v) => !v);
              }}
            >
              Drone (Sa + Pa)
            </ToggleButton>
          </>
        ) : null}
        <MidiConnect
          handlers={{
            noteOn: (note, velocity) => handlers.current.noteOn(note, velocity),
            noteOff: (note) => handlers.current.noteOff(note),
            sustain: setPedal,
          }}
        />
      </InstrumentToolbar>

      <div className="flex items-center justify-between gap-2 text-sm">
        <button
          type="button"
          onClick={() => setStart(alignedLow - 12)}
          disabled={!canShiftDown}
          className="min-h-9 rounded-full border border-line bg-surface px-3 hover:bg-surface-2 disabled:opacity-50"
        >
          ← Octave down
        </button>
        <span className="text-muted" aria-live="polite">
          {noteName(alignedLow)} to {noteName(visibleHigh)}
        </span>
        <button
          type="button"
          onClick={() => setStart(alignedLow + 12)}
          disabled={!canShiftUp}
          className="min-h-9 rounded-full border border-line bg-surface px-3 hover:bg-surface-2 disabled:opacity-50"
        >
          Octave up →
        </button>
      </div>

      <div ref={containerRef}>
        <PianoKeyboard
          low={alignedLow}
          high={visibleHigh}
          playableLow={spec.low}
          playableHigh={spec.high}
          active={active}
          onPress={noteOn}
          onRelease={noteOff}
          label={label}
          hint={showHints || labels === "keys" ? (midi) => hints.get(midi) ?? null : undefined}
          ariaLabel={`${spec.id} keyboard from ${noteName(alignedLow)} to ${noteName(visibleHigh)}`}
        />
      </div>
    </section>
  );
}
