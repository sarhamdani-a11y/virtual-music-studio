"use client";

import { useCallback, useRef } from "react";
import { KEYBOARD_INSTRUMENTS } from "@/lib/audio/instruments";
import { useLazyInstrument } from "@/components/instruments/useAudioEngine";

/** Piano sound for the theory tools: play notes together (chord) or one after another (arpeggio, scale). */
export function usePianoPlayback() {
  const getPiano = useLazyInstrument(KEYBOARD_INSTRUMENTS.piano.create);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    for (const t of timers.current) clearTimeout(t);
    timers.current = [];
  };

  const playTogether = useCallback(
    (notes: number[], seconds = 1.6) => {
      clear();
      const piano = getPiano();
      if (!piano) return;
      piano.allNotesOff();
      for (const midi of notes) piano.noteOn(midi, 0.7);
      timers.current.push(setTimeout(() => notes.forEach((m) => piano.noteOff(m)), seconds * 1000));
    },
    [getPiano],
  );

  const playInSequence = useCallback(
    (notes: number[], stepMs = 320, onStep?: (index: number | null) => void) => {
      clear();
      const piano = getPiano();
      if (!piano) return;
      piano.allNotesOff();
      notes.forEach((midi, index) => {
        timers.current.push(
          setTimeout(() => {
            piano.noteOn(midi, 0.7);
            onStep?.(index);
            timers.current.push(setTimeout(() => piano.noteOff(midi), stepMs * 0.95));
          }, index * stepMs),
        );
      });
      timers.current.push(setTimeout(() => onStep?.(null), notes.length * stepMs));
    },
    [getPiano],
  );

  return { playTogether, playInSequence, getPiano };
}
