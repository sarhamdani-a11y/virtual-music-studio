"use client";

import { useState, type ReactNode } from "react";
import { getAudioEngine } from "@/lib/audio/engine";
import { OutputMeter } from "./OutputMeter";
import { RecorderControls } from "./RecorderControls";
import { useEngineState, useHydrated } from "./useAudioEngine";

const STATE_TEXT = {
  idle: "Press any key or tap the instrument to start sound.",
  running: "Sound on.",
  suspended: "Sound paused by the browser. Tap the instrument to resume.",
  unsupported: "This browser cannot play audio (Web Audio API missing). Try a current Chrome, Edge, Firefox or Safari.",
  error: "Audio could not start on this device.",
} as const;

/** Shared controls: volume, reverb, level meter, recorder (when `recordAs` is set), audio status and extras. */
export function InstrumentToolbar({ children, recordAs }: { children?: ReactNode; recordAs?: string }) {
  const engine = getAudioEngine();
  const state = useEngineState();
  const hydrated = useHydrated();
  const [volume, setVolume] = useState(() => engine.getVolume());
  const [reverb, setReverb] = useState(() => engine.getReverb());

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-card border border-line bg-surface px-4 py-3 text-sm">
      <label className="flex items-center gap-2">
        <span>Volume</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(event) => {
            const value = Number(event.target.value);
            setVolume(value);
            engine.setVolume(value);
          }}
          className="w-24 accent-[var(--accent)]"
        />
      </label>
      <label className="flex items-center gap-2">
        <span>Reverb</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={reverb}
          onChange={(event) => {
            const value = Number(event.target.value);
            setReverb(value);
            engine.setReverb(value);
          }}
          className="w-24 accent-[var(--accent)]"
        />
      </label>
      {children}
      <OutputMeter />
      {recordAs ? <RecorderControls instrument={recordAs} /> : null}
      <p
        role="status"
        data-testid="audio-status"
        data-state={state}
        data-hydrated={hydrated}
        className="basis-full text-xs text-muted"
      >
        {state === "error" && engine.errorMessage ? `${STATE_TEXT.error} (${engine.errorMessage})` : STATE_TEXT[state]}
      </p>
    </div>
  );
}

export function ToggleButton({
  pressed,
  onToggle,
  children,
  title,
}: {
  pressed: boolean;
  onToggle: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      title={title}
      onClick={onToggle}
      className={`min-h-9 rounded-full border px-3 text-sm transition-colors ${
        pressed ? "border-accent bg-accent text-accent-contrast" : "border-line bg-surface hover:bg-surface-2"
      }`}
    >
      {children}
    </button>
  );
}
