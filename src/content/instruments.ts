/**
 * Guide content for instrument pages. Everything here describes behaviour that
 * exists in the player components; update both together.
 */
export interface ShortcutRow {
  keys: string;
  action: string;
}

export interface InstrumentGuide {
  id: string;
  h1: string;
  /** Heading for the steps section; defaults to "How to play the <h1>". */
  howToHeading?: string;
  lead: string;
  howTo: string[];
  shortcuts: ShortcutRow[];
  tips: string[];
  faq: { q: string; a: string }[];
}

const KEYBOARD_ROWS: ShortcutRow[] = [
  { keys: "Z S X D C V G B H N J M", action: "Lower octave, from the first C shown (white and black keys)" },
  { keys: "Q 2 W 3 E R 5 T 6 Y 7 U I", action: "Upper octave, one octave higher" },
  { keys: "← and →", action: "Move the keyboard down or up an octave" },
];

const SOUND_NOTE =
  "The sound is generated live in your browser by our own synthesis code, not from recordings, so it starts instantly and works offline once the page has loaded.";

export const INSTRUMENT_GUIDES = {
  piano: {
    id: "piano",
    h1: "Virtual piano",
    lead: "Play an 88-key piano with your computer keyboard, mouse, touchscreen or a MIDI keyboard. It has a sustain pedal, note labels and velocity.",
    howTo: [
      "Press any mapped key (Z to M for the lower octave, Q to I for the upper one) or tap a key on screen. The first press switches the sound on.",
      "Hold Space for the sustain pedal, or click Sustain to latch it on.",
      "Use Octave up and Octave down, or the arrow keys, to reach all 88 keys from A0 to C8.",
      "Press nearer the front edge of an on-screen key to play louder, or connect a MIDI keyboard for full velocity.",
    ],
    shortcuts: [...KEYBOARD_ROWS, { keys: "Space (hold)", action: "Sustain pedal" }],
    tips: [
      "Turn on note names while you learn the keyboard, then switch to Keyboard keys only.",
      "A wider screen shows more octaves at once. On a phone, turn it sideways.",
      SOUND_NOTE,
    ],
    faq: [
      {
        q: "Can I play the virtual piano with a MIDI keyboard?",
        a: "Yes, in Chrome, Edge and Firefox on desktop. Click Connect MIDI keyboard and allow access. Note velocity and the sustain pedal (CC64) are supported. Safari does not support Web MIDI.",
      },
      {
        q: "Why is there no sound?",
        a: "Browsers start audio only after you press a key or tap the page. On an iPhone, also check the silent switch, because it can mute web audio.",
      },
    ],
  },
  guitar: {
    id: "guitar",
    h1: "Virtual guitar",
    lead: "Strum chords or pick single notes on a six-string acoustic guitar in standard tuning, with a full fretboard you can tap.",
    howTo: [
      "Choose a chord with the buttons or the number keys 1 to 0. Each chord strums as you pick it.",
      "Press Space to strum down and Shift + Space to strum up, to play rhythms with the chord you chose.",
      "Pick single strings of the chord with A S D F G H, from the low E string to the high E string.",
      "Tap any string at any fret on the fretboard to play that note.",
    ],
    shortcuts: [
      { keys: "1 to 0", action: "Choose and strum C, G, D, A, E, Am, Em, Dm, F, E7" },
      { keys: "Shift + 1 to 0", action: "Choose and strum the chord upwards" },
      { keys: "Space / Shift + Space", action: "Strum the current chord down or up" },
      { keys: "A S D F G H", action: "Pluck strings 6 to 1 of the current chord" },
    ],
    tips: [
      "A string plays one note at a time, as on a real guitar: plucking it again cuts the last note.",
      "Practise changing between G, C and D, the chords behind thousands of songs.",
      SOUND_NOTE,
    ],
    faq: [
      {
        q: "Which tuning does the virtual guitar use?",
        a: "Standard tuning: E2, A2, D3, G3, B3, E4 from the lowest string to the highest.",
      },
      {
        q: "Can I play it with a MIDI keyboard?",
        a: "Yes. Each note is played on the highest string that can reach it, from the open string up to the 15th fret.",
      },
    ],
  },
  drums: {
    id: "drums",
    h1: "Virtual drums",
    lead: "A ten-piece drum kit with kick, snare, hi-hats, toms, crash, ride and clap that you can play with your keyboard, fingers or MIDI pads.",
    howTo: [
      "Tap a pad or press its key. Space is the kick drum and S is the snare.",
      "J plays the closed hi-hat, which also cuts off a ringing open hi-hat (A), as on a real kit.",
      "Try a basic rock beat: kick on beats 1 and 3, snare on 2 and 4, closed hi-hat on every eighth note.",
    ],
    shortcuts: [
      { keys: "Space", action: "Kick" },
      { keys: "S / D", action: "Snare / clap" },
      { keys: "J / A", action: "Closed hi-hat / open hi-hat" },
      { keys: "W / E / F", action: "High, mid and floor tom" },
      { keys: "Q / R", action: "Crash / ride" },
    ],
    tips: [
      "Use two hands: left hand on A S D F, right thumb on Space, right fingers on J.",
      "MIDI drum pads use the General MIDI drum map (kick 36, snare 38, closed hi-hat 42 and so on).",
      SOUND_NOTE,
    ],
    faq: [
      {
        q: "Can I play the drums on a phone or tablet?",
        a: "Yes. The pads respond to multi-touch, so you can hit several at once.",
      },
    ],
  },
  flute: {
    id: "flute",
    h1: "Virtual flute",
    lead: "Play a concert flute from middle C to C7 with breath, natural vibrato and one note at a time, like the real instrument.",
    howTo: [
      "Hold a key to sustain a note; it fades in with a breath and grows a gentle vibrato.",
      "The flute plays one note at a time. Holding two keys plays the newest one; let it go to return to the other.",
      "Use Octave up for the higher register (C5 to C7).",
    ],
    shortcuts: KEYBOARD_ROWS,
    tips: ["Play slowly and hold each note for its full length to practise breath phrasing.", SOUND_NOTE],
    faq: [
      {
        q: "What range does the virtual flute cover?",
        a: "C4 (middle C) to C7, the usual range of a concert flute. Keys outside it are greyed out.",
      },
    ],
  },
  violin: {
    id: "violin",
    h1: "Virtual violin",
    lead: "Play bowed violin notes from G3 to A7 that sustain while you hold a key, with delayed vibrato and up to six notes at once.",
    howTo: [
      "Hold a key for a long bowed note. Vibrato starts after a moment, as a violinist would add it.",
      "Play two notes together for double stops.",
      "The lowest note is G3, the open G string. Keys below it are greyed out.",
    ],
    shortcuts: KEYBOARD_ROWS,
    tips: ["Add some reverb for a concert-hall feel.", SOUND_NOTE],
    faq: [
      {
        q: "Can I use a MIDI keyboard with the virtual violin?",
        a: "Yes, in Chrome, Edge and Firefox on desktop. Click Connect MIDI keyboard. Velocity sets how strongly each note is bowed.",
      },
    ],
  },
  harmonium: {
    id: "harmonium",
    h1: "Online harmonium",
    lead: "A hand harmonium with two reed banks, a Sa-Pa drone and sargam labels, for practising ragas, bhajans, kirtan and ghazals.",
    howTo: [
      "Pick your Sa (tonic) from the Sa menu. The keys are labelled Sa Re Ga Ma Pa Dha Ni from it.",
      "Turn on Drone to hold Sa and the Pa below it while you play the melody.",
      "Hold keys to sustain notes, as when pumping the bellows. Play chords by holding several keys.",
    ],
    shortcuts: KEYBOARD_ROWS,
    tips: [
      "Komal (flat) notes are shown in lower case (re, ga, dha, ni) and tivra Ma as Ma'.",
      "For kirtan in C, set Sa to C and turn on the drone; for a higher voice try D or E.",
      SOUND_NOTE,
    ],
    faq: [
      {
        q: "Can I change the scale (Sa) of the harmonium?",
        a: "Yes. Choose any of the 12 notes as Sa. The sargam labels and the drone follow it.",
      },
      {
        q: "Does it work on mobile?",
        a: "Yes, with touch, including several keys at once. Turn the phone sideways to see more keys.",
      },
    ],
  },
} satisfies Record<string, InstrumentGuide>;
