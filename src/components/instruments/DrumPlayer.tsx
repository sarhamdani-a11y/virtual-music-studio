"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DRUM_PADS, DrumKit } from "@/lib/audio/instruments/drum-kit";
import type { DrumId } from "@/lib/audio/render/drums";
import { shouldIgnoreKeyEvent } from "@/lib/audio/input/keyboard-map";
import { InstrumentToolbar } from "./InstrumentToolbar";
import { MidiConnect } from "./MidiConnect";
import { useLazyInstrument } from "./useAudioEngine";

const createKit = (engine: ConstructorParameters<typeof DrumKit>[0], output: AudioNode) => {
  const kit = new DrumKit(engine, output);
  kit.prewarm();
  return kit;
};

export function DrumPlayer() {
  const getKit = useLazyInstrument(createKit);
  const [lit, setLit] = useState<ReadonlySet<DrumId>>(new Set());
  const timers = useRef(new Map<DrumId, ReturnType<typeof setTimeout>>());

  const hit = useCallback(
    (id: DrumId, velocity = 0.9) => {
      getKit()?.hit(id, velocity);
      setLit((current) => new Set(current).add(id));
      clearTimeout(timers.current.get(id));
      timers.current.set(
        id,
        setTimeout(() => {
          setLit((current) => {
            const next = new Set(current);
            next.delete(id);
            return next;
          });
        }, 120),
      );
    },
    [getKit],
  );

  useEffect(() => {
    const map = timers.current;
    const down = (event: KeyboardEvent) => {
      if (event.repeat || shouldIgnoreKeyEvent(event)) return;
      const pad = DRUM_PADS.find((p) => p.code === event.code);
      if (!pad) return;
      event.preventDefault();
      hit(pad.id);
    };
    window.addEventListener("keydown", down);
    return () => {
      window.removeEventListener("keydown", down);
      map.forEach((timer) => clearTimeout(timer));
    };
  }, [hit]);

  return (
    <section aria-label="Drum kit player" className="space-y-4">
      <InstrumentToolbar recordAs="drums">
        <MidiConnect
          handlers={{
            noteOn: (note, velocity) => {
              const pad = DRUM_PADS.find((p) => p.midi === note);
              if (pad) hit(pad.id, velocity);
            },
            noteOff: () => undefined,
            sustain: () => undefined,
          }}
        />
      </InstrumentToolbar>
      <div
        className="grid touch-none select-none grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3"
        role="group"
        aria-label="Drum pads"
      >
        {DRUM_PADS.map((pad) => (
          <button
            key={pad.id}
            type="button"
            data-pad={pad.id}
            onPointerDown={(event) => {
              event.preventDefault();
              hit(pad.id);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") hit(pad.id);
            }}
            className={`flex aspect-square flex-col sm:aspect-[4/3] items-center justify-center gap-1 rounded-card border text-sm font-semibold transition-colors duration-75 ${lit.has(pad.id) ? "border-accent bg-accent text-accent-contrast" : "border-line bg-surface hover:bg-surface-2"}`}
          >
            <span>{pad.label}</span>
            <span className="rounded border border-current px-1.5 text-xs font-normal opacity-80">{pad.key}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
