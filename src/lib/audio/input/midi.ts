/**
 * Web MIDI input. Access is requested only when the user asks for it (a button),
 * because browsers show a permission prompt. Chromium browsers and Firefox
 * support Web MIDI; Safari does not.
 */
export interface MidiHandlers {
  noteOn(note: number, velocity: number, channel: number): void;
  noteOff(note: number, channel: number): void;
  sustain(on: boolean): void;
  devicesChanged?(names: string[]): void;
}

export type MidiStatus = "unsupported" | "denied" | "connected" | "error";

export function isMidiSupported(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.requestMIDIAccess === "function";
}

/** Parses one MIDI message. Exported for unit tests. */
export function parseMidiMessage(
  data: ArrayLike<number>,
):
  | { type: "noteOn"; note: number; velocity: number; channel: number }
  | { type: "noteOff"; note: number; channel: number }
  | { type: "sustain"; on: boolean }
  | null {
  if (data.length < 3) return null;
  const status = data[0] & 0xf0;
  const channel = data[0] & 0x0f;
  const [, a, b] = [data[0], data[1], data[2]];
  if (status === 0x90 && b > 0) return { type: "noteOn", note: a, velocity: b / 127, channel };
  if (status === 0x80 || (status === 0x90 && b === 0)) return { type: "noteOff", note: a, channel };
  if (status === 0xb0 && a === 64) return { type: "sustain", on: b >= 64 };
  return null;
}

/** Connects to every MIDI input, including devices plugged in later. Returns a disconnect function. */
export async function connectMidi(
  handlers: MidiHandlers,
): Promise<{ status: MidiStatus; disconnect: () => void; error?: string }> {
  if (!isMidiSupported()) return { status: "unsupported", disconnect: () => undefined };
  let access: MIDIAccess;
  try {
    access = await navigator.requestMIDIAccess({ sysex: false });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : "";
    return {
      status: name === "SecurityError" || name === "NotAllowedError" ? "denied" : "error",
      disconnect: () => undefined,
      error: error instanceof Error ? error.message : String(error),
    };
  }

  const onMessage = (event: MIDIMessageEvent) => {
    if (!event.data) return;
    const message = parseMidiMessage(event.data);
    if (!message) return;
    if (message.type === "noteOn") handlers.noteOn(message.note, message.velocity, message.channel);
    else if (message.type === "noteOff") handlers.noteOff(message.note, message.channel);
    else handlers.sustain(message.on);
  };

  const attach = () => {
    const names: string[] = [];
    access.inputs.forEach((input) => {
      input.onmidimessage = onMessage;
      names.push(input.name ?? "MIDI device");
    });
    handlers.devicesChanged?.(names);
  };
  attach();
  access.onstatechange = attach;

  return {
    status: "connected",
    disconnect: () => {
      access.onstatechange = null;
      access.inputs.forEach((input) => {
        input.onmidimessage = null;
      });
    },
  };
}
