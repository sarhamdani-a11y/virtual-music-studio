"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { connectMidi, isMidiSupported, type MidiHandlers } from "@/lib/audio/input/midi";

/**
 * "Connect MIDI keyboard" button. Requests Web MIDI access only on click.
 * Handlers are read through a ref so they always see the latest state.
 */
export function MidiConnect({ handlers }: { handlers: MidiHandlers }) {
  const handlersRef = useRef(handlers);
  const disconnectRef = useRef<() => void>(() => undefined);
  const [message, setMessage] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  // Server render assumes support; the client corrects it after hydration without a mismatch.
  const supported = useSyncExternalStore(
    () => () => undefined,
    isMidiSupported,
    () => true,
  );

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => () => disconnectRef.current(), []);

  if (!supported) {
    return <span className="text-xs text-muted">MIDI keyboards: not supported in this browser</span>;
  }

  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        disabled={connected}
        onClick={async () => {
          const result = await connectMidi({
            noteOn: (...args) => handlersRef.current.noteOn(...args),
            noteOff: (...args) => handlersRef.current.noteOff(...args),
            sustain: (on) => handlersRef.current.sustain(on),
            devicesChanged: (names) =>
              setMessage(names.length > 0 ? `MIDI: ${names.join(", ")}` : "MIDI on. Plug in a keyboard."),
          });
          disconnectRef.current = result.disconnect;
          if (result.status === "connected") setConnected(true);
          else if (result.status === "denied") setMessage("MIDI access was blocked. Allow it in the site settings.");
          else setMessage("MIDI could not start in this browser.");
        }}
        className="min-h-9 rounded-full border border-line bg-surface px-3 text-sm hover:bg-surface-2 disabled:opacity-70"
      >
        {connected ? "MIDI connected" : "Connect MIDI keyboard"}
      </button>
      {message ? (
        <span role="status" className="text-xs text-muted">
          {message}
        </span>
      ) : null}
    </span>
  );
}
