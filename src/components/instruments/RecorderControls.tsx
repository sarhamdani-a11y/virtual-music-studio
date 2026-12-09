"use client";

import { useEffect, useRef, useState } from "react";
import { getAudioEngine } from "@/lib/audio/engine";
import { MAX_RECORDING_SECONDS, MasterRecorder, type Recording } from "@/lib/audio/recorder";

type Status = "idle" | "starting" | "recording" | "unsupported" | "error";

function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function fileName(instrument: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${instrument}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.wav`;
}

/**
 * Record what you play, listen back and download a WAV. Everything stays in the
 * browser: the recording is never uploaded (cloud saves come with accounts).
 */
export function RecorderControls({ instrument }: { instrument: string }) {
  const recorder = useRef<MasterRecorder | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [take, setTake] = useState<(Recording & { name: string }) | null>(null);
  const [note, setNote] = useState<string | null>(null);

  // Tick the timer while recording.
  useEffect(() => {
    if (status !== "recording") return;
    const timer = setInterval(() => setElapsed(recorder.current?.seconds ?? 0), 250);
    return () => clearInterval(timer);
  }, [status]);

  // Free the previous take's memory when it is replaced or the page closes.
  useEffect(() => {
    const url = take?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [take]);

  useEffect(() => () => recorder.current?.dispose(), []);

  const stop = async () => {
    const result = await recorder.current?.stop();
    setStatus("idle");
    if (result) setTake({ ...result, name: fileName(instrument) });
    else setNote("Nothing was recorded.");
  };

  const start = async () => {
    setNote(null);
    const engine = getAudioEngine();
    const context = engine.ensure();
    const output = engine.output;
    if (!context || !output || !MasterRecorder.isSupported(context)) {
      setStatus("unsupported");
      return;
    }
    setStatus("starting");
    try {
      recorder.current ??= new MasterRecorder(context, output);
      await recorder.current.start(() => {
        setNote(`Recording stopped at the ${MAX_RECORDING_SECONDS / 60}-minute limit.`);
        void stop();
      });
      setTake(null);
      setElapsed(0);
      setStatus("recording");
    } catch {
      setStatus("error");
    }
  };

  if (status === "unsupported") {
    return <span className="text-xs text-muted">Recording is not supported in this browser.</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="recorder" data-status={status}>
      {status === "recording" ? (
        <button
          type="button"
          onClick={() => void stop()}
          className="flex min-h-9 items-center gap-2 rounded-full bg-danger px-3 text-sm font-medium text-bg"
        >
          <span className="h-2.5 w-2.5 rounded-sm bg-bg" aria-hidden="true" />
          Stop <span className="tabular-nums">{formatTime(elapsed)}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void start()}
          disabled={status === "starting"}
          className="flex min-h-9 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm hover:bg-surface-2 disabled:opacity-60"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden="true" />
          Record
        </button>
      )}
      {take ? (
        <>
          <audio controls src={take.url} className="h-9 max-w-56" aria-label="Your recording" />
          <a
            href={take.url}
            download={take.name}
            data-testid="download-recording"
            className="min-h-9 rounded-full border border-line bg-surface px-3 text-sm leading-9 hover:bg-surface-2"
          >
            Download WAV ({formatTime(take.seconds)})
          </a>
          <button
            type="button"
            onClick={() => setTake(null)}
            className="min-h-9 px-2 text-sm text-muted hover:text-text"
          >
            Discard
          </button>
        </>
      ) : null}
      {status === "error" ? <span className="text-xs text-danger">The recorder could not start.</span> : null}
      {note ? <span className="text-xs text-muted">{note}</span> : null}
    </div>
  );
}
