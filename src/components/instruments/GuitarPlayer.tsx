"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Guitar } from "@/lib/audio/instruments/guitar";
import { shouldIgnoreKeyEvent } from "@/lib/audio/input/keyboard-map";
import { GUITAR_CHORDS, STANDARD_TUNING, type ChordShape } from "@/lib/audio/render/guitar";
import { noteName } from "@/lib/audio/notes";
import { InstrumentToolbar } from "./InstrumentToolbar";
import { MidiConnect } from "./MidiConnect";
import { useLazyInstrument } from "./useAudioEngine";

const SHOWN_FRETS = 12;
const CHORD_KEYS = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0"];
/** Pluck keys from the low E string (6th) to the high E string (1st). */
const STRING_KEYS = ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH"];
const STRING_KEY_LABELS = ["A", "S", "D", "F", "G", "H"];
const FRET_MARKERS = new Set([3, 5, 7, 9, 12]);

const createGuitar = (engine: ConstructorParameters<typeof Guitar>[0], output: AudioNode) => new Guitar(engine, output);

export function GuitarPlayer() {
  const getGuitar = useLazyInstrument(createGuitar);
  const [chord, setChord] = useState<ChordShape>(GUITAR_CHORDS[0]);
  const [ringing, setRinging] = useState<ReadonlySet<number>>(new Set());
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const prewarmed = useRef(false);

  const flash = useCallback((string: number) => {
    setRinging((current) => new Set(current).add(string));
    clearTimeout(timers.current.get(string));
    timers.current.set(
      string,
      setTimeout(() => {
        setRinging((current) => {
          const next = new Set(current);
          next.delete(string);
          return next;
        });
      }, 220),
    );
  }, []);

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((timer) => clearTimeout(timer));
  }, []);

  const guitar = useCallback(() => {
    const instance = getGuitar();
    if (instance && !prewarmed.current) {
      prewarmed.current = true;
      instance.prewarm();
    }
    return instance;
  }, [getGuitar]);

  const strum = useCallback(
    (shape: ChordShape, direction: "down" | "up") => guitar()?.strum(shape, direction, 0.8, flash),
    [guitar, flash],
  );

  const pluck = useCallback(
    (string: number, fret: number) => {
      if (guitar()?.pluck(string, fret) !== null) flash(string);
    },
    [guitar, flash],
  );

  const chordRef = useRef(chord);
  useEffect(() => {
    chordRef.current = chord;
  }, [chord]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat || shouldIgnoreKeyEvent(event)) return;
      const chordIndex = CHORD_KEYS.indexOf(event.code);
      if (chordIndex >= 0) {
        event.preventDefault();
        const shape = GUITAR_CHORDS[chordIndex];
        setChord(shape);
        strum(shape, event.shiftKey ? "up" : "down");
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        strum(chordRef.current, event.shiftKey ? "up" : "down");
        return;
      }
      const string = STRING_KEYS.indexOf(event.code);
      if (string >= 0) {
        event.preventDefault();
        const fret = chordRef.current.frets[string] ?? 0;
        pluck(string, fret);
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [pluck, strum]);

  // Strings drawn high E on top, as in tablature.
  const stringsTopDown = [...STANDARD_TUNING.keys()].reverse();

  return (
    <section aria-label="Guitar player" className="space-y-4">
      <InstrumentToolbar recordAs="guitar">
        <button
          type="button"
          onClick={() => getGuitar()?.mute()}
          className="min-h-9 rounded-full border border-line bg-surface px-3 hover:bg-surface-2"
        >
          Mute strings
        </button>
        <MidiConnect
          handlers={{
            noteOn: (note, velocity) => guitar()?.noteOn(note, velocity),
            noteOff: () => undefined,
            sustain: () => undefined,
          }}
        />
      </InstrumentToolbar>

      <div>
        <h2 className="mb-2 text-sm font-medium">Chords (keys 1 to 0; hold Shift to strum up)</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chords">
          {GUITAR_CHORDS.map((shape, index) => (
            <button
              key={shape.name}
              type="button"
              aria-pressed={chord.name === shape.name}
              data-chord={shape.name}
              onPointerDown={(event) => {
                event.preventDefault();
                setChord(shape);
                strum(shape, "down");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  setChord(shape);
                  strum(shape, "down");
                }
              }}
              className={`min-h-11 min-w-14 rounded-card border px-3 text-sm font-semibold ${
                chord.name === shape.name
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-line bg-surface hover:bg-surface-2"
              }`}
            >
              {shape.name}
              <span className="ml-1 text-xs font-normal opacity-70">{(index + 1) % 10}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onPointerDown={(event) => {
              event.preventDefault();
              strum(chord, "down");
            }}
            className="min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-accent-contrast hover:bg-accent-hover"
          >
            Strum down (Space)
          </button>
          <button
            type="button"
            onPointerDown={(event) => {
              event.preventDefault();
              strum(chord, "up");
            }}
            className="min-h-11 rounded-full border border-line bg-surface px-5 text-sm font-medium hover:bg-surface-2"
          >
            Strum up (Shift + Space)
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-card border border-line bg-[#3b2a1e] p-2">
        <table
          className="w-full min-w-[640px] table-fixed border-collapse"
          aria-label="Fretboard: tap a string at a fret to play it"
        >
          <thead>
            <tr>
              <th scope="col" className="w-20 text-left text-xs font-normal text-amber-100/80">
                String
              </th>
              {Array.from({ length: SHOWN_FRETS + 1 }, (_, fret) => (
                <th key={fret} scope="col" className="text-xs font-normal text-amber-100/80">
                  {fret === 0 ? "Open" : fret}
                  {FRET_MARKERS.has(fret) ? " •" : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stringsTopDown.map((string) => (
              <tr key={string} data-string={string} data-ringing={ringing.has(string) || undefined}>
                <th scope="row" className="pr-2 text-left text-xs font-normal text-amber-100">
                  {noteName(STANDARD_TUNING[string])}{" "}
                  <span className="text-amber-100/70">({STRING_KEY_LABELS[string]})</span>
                </th>
                {Array.from({ length: SHOWN_FRETS + 1 }, (_, fret) => {
                  const inChord = chord.frets[string] === fret;
                  const midi = STANDARD_TUNING[string] + fret;
                  return (
                    <td key={fret} className="border-l border-amber-200/40 p-0">
                      <button
                        type="button"
                        aria-label={`String ${6 - string}, ${fret === 0 ? "open" : `fret ${fret}`}: ${noteName(midi)}`}
                        onPointerDown={(event) => {
                          event.preventDefault();
                          pluck(string, fret);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            pluck(string, fret);
                          }
                        }}
                        className="relative flex h-9 w-full items-center justify-center"
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute inset-x-0 top-1/2 -translate-y-1/2 ${
                            ringing.has(string) ? "bg-amber-200" : "bg-neutral-300"
                          }`}
                          style={{ height: `${1 + (string < 3 ? 3 - string : 0)}px` }}
                        />
                        {inChord ? (
                          <span className="relative z-10 h-5 w-5 rounded-full bg-accent text-[10px] leading-5 text-accent-contrast">
                            {noteName(midi, { octave: false })}
                          </span>
                        ) : fret === 0 && chord.frets[string] === null ? (
                          <span
                            className="relative z-10 text-sm font-semibold text-amber-100"
                            title="Not played in this chord"
                          >
                            ×
                          </span>
                        ) : null}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">
        × marks a string that the chord does not use. Pluck single strings of the chord with A S D F G H (low E to high
        E).
      </p>
    </section>
  );
}
