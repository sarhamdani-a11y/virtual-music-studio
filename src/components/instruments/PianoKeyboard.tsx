"use client";

import { useMemo, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { isBlackKey, midiRange, noteId, noteName } from "@/lib/audio/notes";

export interface PianoKeyboardProps {
  low: number;
  high: number;
  active: ReadonlySet<number>;
  onPress(midi: number, velocity: number): void;
  onRelease(midi: number): void;
  /** Text printed on a key (note name, sargam, keyboard hint) or null. */
  label?: (midi: number) => string | null;
  /** Secondary label (computer key) printed above the note label. */
  hint?: (midi: number) => string | null;
  /** Keys outside the instrument's real range are shown but disabled. */
  playableLow?: number;
  playableHigh?: number;
  ariaLabel: string;
}

/**
 * On-screen keyboard. Supports mouse, pen and multi-touch, and glissando
 * (sliding across keys). Velocity comes from pen pressure, or from how far
 * down the key it is pressed (nearer the front edge is louder).
 */
export function PianoKeyboard({
  low,
  high,
  active,
  onPress,
  onRelease,
  label,
  hint,
  playableLow = low,
  playableHigh = high,
  ariaLabel,
}: PianoKeyboardProps) {
  const pointers = useRef(new Map<number, number>());
  const notes = useMemo(() => midiRange(low, high), [low, high]);
  const whiteKeys = notes.filter((m) => !isBlackKey(m));
  const whiteWidth = 100 / whiteKeys.length;

  const keyAt = (x: number, y: number): { midi: number; velocity: number } | null => {
    const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-midi]");
    if (!element || element.dataset.disabled === "true") return null;
    const rect = element.getBoundingClientRect();
    const depth = Math.min(1, Math.max(0, (y - rect.top) / rect.height));
    return { midi: Number(element.dataset.midi), velocity: 0.45 + 0.55 * depth };
  };

  const press = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const hit = keyAt(event.clientX, event.clientY);
    if (!hit) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const velocity = event.pointerType === "pen" && event.pressure > 0 ? 0.3 + 0.7 * event.pressure : hit.velocity;
    pointers.current.set(event.pointerId, hit.midi);
    onPress(hit.midi, velocity);
  };

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = pointers.current.get(event.pointerId);
    if (current === undefined) return;
    const hit = keyAt(event.clientX, event.clientY);
    if (!hit || hit.midi === current) return;
    onRelease(current);
    pointers.current.set(event.pointerId, hit.midi);
    onPress(hit.midi, hit.velocity);
  };

  const release = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = pointers.current.get(event.pointerId);
    if (current === undefined) return;
    pointers.current.delete(event.pointerId);
    onRelease(current);
  };

  let whiteIndex = 0;
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="relative h-44 w-full touch-none select-none sm:h-52"
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(event) => event.preventDefault()}
      data-testid="keyboard"
    >
      {notes.map((midi) => {
        const black = isBlackKey(midi);
        const disabled = midi < playableLow || midi > playableHigh;
        const pressed = active.has(midi);
        const text = label?.(midi) ?? null;
        const keyHint = hint?.(midi) ?? null;
        const left = black ? whiteIndex * whiteWidth - whiteWidth * 0.3 : whiteIndex * whiteWidth;
        if (!black) whiteIndex++;
        return (
          <div
            key={midi}
            role="button"
            tabIndex={-1}
            // Accessible name starts with the visible text (WCAG 2.5.3), then the full note name.
            aria-label={[keyHint, text, text === noteName(midi) ? null : noteName(midi)].filter(Boolean).join(" ")}
            aria-pressed={pressed}
            aria-disabled={disabled || undefined}
            data-midi={midi}
            data-note={noteId(midi)}
            data-color={black ? "black" : "white"}
            data-disabled={disabled ? "true" : undefined}
            style={{ left: `${left}%`, width: `${black ? whiteWidth * 0.6 : whiteWidth}%` }}
            className={
              black
                ? `absolute top-0 z-10 flex h-[62%] flex-col items-center justify-end gap-0.5 rounded-b-md pb-1.5 text-[10px] font-medium text-white/80 ${
                    pressed ? "bg-accent" : disabled ? "bg-neutral-500" : "bg-neutral-900"
                  }`
                : `absolute top-0 flex h-full flex-col items-center justify-end gap-0.5 rounded-b-lg border border-neutral-300 pb-2 text-[11px] text-neutral-600 ${
                    pressed ? "bg-accent-soft" : disabled ? "bg-neutral-200" : "bg-white"
                  }`
            }
          >
            {keyHint ? <span className={black ? "text-white/70" : "text-neutral-500"}>{keyHint}</span> : null}
            {text ? <span className="font-medium">{text}</span> : null}
          </div>
        );
      })}
    </div>
  );
}
