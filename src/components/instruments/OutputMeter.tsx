"use client";

import { useEffect, useRef } from "react";
import { getAudioEngine } from "@/lib/audio/engine";

/**
 * Output level meter. Reads the engine's analyser every animation frame and
 * writes straight to the DOM (no React re-render per frame). The latest peak is
 * mirrored in `data-peak` so automated tests can verify that sound is produced.
 */
export function OutputMeter() {
  const barRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    let buffer: Float32Array<ArrayBuffer> | null = null;
    let held = 0;
    const tick = () => {
      const analyser = getAudioEngine().analyser;
      if (analyser && barRef.current && rootRef.current) {
        buffer ??= new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(buffer);
        let max = 0;
        for (const v of buffer) max = Math.max(max, Math.abs(v));
        held = Math.max(max, held * 0.92);
        barRef.current.style.transform = `scaleX(${Math.min(1, held)})`;
        if (max > Number(rootRef.current.dataset.peak ?? 0)) rootRef.current.dataset.peak = max.toFixed(3);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div ref={rootRef} data-testid="output-meter" data-peak="0" className="flex items-center gap-2">
      <span className="text-xs text-muted">Level</span>
      <div className="h-2 w-24 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div ref={barRef} className="h-full w-full origin-left scale-x-0 rounded-full bg-accent" />
      </div>
    </div>
  );
}
