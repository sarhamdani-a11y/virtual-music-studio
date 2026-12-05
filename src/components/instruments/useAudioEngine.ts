"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { getAudioEngine, type AudioEngine, type EngineState } from "@/lib/audio/engine";

/** Engine status for the UI. Server render and first client render both report "idle". */
export function useEngineState(): EngineState {
  const engine = getAudioEngine();
  return useSyncExternalStore(
    (listener) => engine.subscribe(listener),
    () => engine.state,
    () => "idle",
  );
}

/** True once the component has hydrated, so tests and UI know input handlers are attached. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
}

/**
 * Creates an instrument lazily on the first user gesture (browsers only allow
 * audio to start from one) and disposes it when the component unmounts.
 * Returns a getter that is safe to call from event handlers.
 */
export function useLazyInstrument<T extends { dispose(): void }>(
  create: (engine: AudioEngine, output: AudioNode) => T,
): () => T | null {
  const ref = useRef<T | null>(null);
  const createRef = useRef(create);

  useEffect(() => {
    createRef.current = create;
  }, [create]);

  useEffect(
    () => () => {
      ref.current?.dispose();
      ref.current = null;
    },
    [],
  );

  return useCallback(() => {
    if (ref.current) {
      getAudioEngine().ensure();
      return ref.current;
    }
    const engine = getAudioEngine();
    const context = engine.ensure();
    if (!context) return null;
    ref.current = createRef.current(engine, engine.input);
    return ref.current;
  }, []);
}
