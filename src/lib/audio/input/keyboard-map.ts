/**
 * Computer-keyboard layout for keyboard instruments. Uses KeyboardEvent.code
 * (physical key position), so it works the same on QWERTY, AZERTY and QWERTZ.
 *
 * Two rows, like a tracker layout:
 *   lower octave  Z S X D C V G B H N J M , L . ; /
 *   upper octave  Q 2 W 3 E R 5 T 6 Y 7 U I 9 O 0 P [ = ]
 * Offsets are semitones above the lower octave's C.
 */
export const KEY_OFFSETS: Readonly<Record<string, number>> = {
  KeyZ: 0,
  KeyS: 1,
  KeyX: 2,
  KeyD: 3,
  KeyC: 4,
  KeyV: 5,
  KeyG: 6,
  KeyB: 7,
  KeyH: 8,
  KeyN: 9,
  KeyJ: 10,
  KeyM: 11,
  Comma: 12,
  KeyL: 13,
  Period: 14,
  Semicolon: 15,
  Slash: 16,
  KeyQ: 12,
  Digit2: 13,
  KeyW: 14,
  Digit3: 15,
  KeyE: 16,
  KeyR: 17,
  Digit5: 18,
  KeyT: 19,
  Digit6: 20,
  KeyY: 21,
  Digit7: 22,
  KeyU: 23,
  KeyI: 24,
  Digit9: 25,
  KeyO: 26,
  Digit0: 27,
  KeyP: 28,
  BracketLeft: 29,
  Equal: 30,
  BracketRight: 31,
};

const KEY_LABELS: Readonly<Record<string, string>> = {
  Comma: ",",
  Period: ".",
  Semicolon: ";",
  Slash: "/",
  BracketLeft: "[",
  BracketRight: "]",
  Equal: "=",
};

export function keyLabel(code: string): string {
  if (KEY_LABELS[code]) return KEY_LABELS[code];
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  return code;
}

/** MIDI note for a key press, or null when the key is not mapped. */
export function midiForCode(code: string, baseMidi: number): number | null {
  const offset = KEY_OFFSETS[code];
  return offset === undefined ? null : baseMidi + offset;
}

/**
 * Label shown on each on-screen key. Where both rows reach the same note
 * (the upper row starts one octave up), the upper-row key wins because the
 * upper row is listed last in KEY_OFFSETS.
 */
export function keyHints(baseMidi: number): Map<number, string> {
  const hints = new Map<number, string>();
  for (const [code, offset] of Object.entries(KEY_OFFSETS)) hints.set(baseMidi + offset, keyLabel(code));
  return hints;
}

/** True when a key event should be left to the page (typing in a field, shortcuts). */
export function shouldIgnoreKeyEvent(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return true;
  const target = event.target as HTMLElement | null;
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}
