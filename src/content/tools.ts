import type { InstrumentGuide } from "./instruments";

/** Guide content for tool pages. Describes only behaviour that exists in src/components/tools. */
export const TOOL_GUIDES = {
  metronome: {
    id: "metronome",
    h1: "Online metronome",
    howToHeading: "How to use the metronome",
    lead: "A free metronome with a steady, sample-accurate click from 20 to 300 BPM, time signatures from 2/4 to 12/8, subdivisions and tap tempo.",
    howTo: [
      "Press Start or Space. The first beat of each bar has a higher, louder click.",
      "Set the tempo with the slider, the + and − buttons or the arrow keys (hold Shift for steps of 10).",
      "Tap T in time with a song to find its tempo.",
      "Choose a time signature. In 6/8, 9/8 and 12/8 the BPM counts eighth notes and each group of three gets a lighter accent.",
      "Add subdivisions (eighths, triplets or sixteenths) to practise fast passages evenly.",
    ],
    shortcuts: [
      { keys: "Space", action: "Start or stop" },
      { keys: "↑ / ↓", action: "Tempo up or down by 1 BPM" },
      { keys: "Shift + ↑ / ↓", action: "Tempo up or down by 10 BPM" },
      { keys: "T", action: "Tap tempo" },
    ],
    tips: [
      "Practise a hard passage slowly until it is clean, then raise the tempo by 4 to 8 BPM at a time.",
      "Clicks are scheduled on the audio clock, not on screen timers, so they stay steady even if the page is busy.",
    ],
    faq: [
      {
        q: "Is this metronome accurate?",
        a: "Yes. Each click is scheduled ahead of time on the Web Audio clock, which is sample-accurate, instead of relying on JavaScript timers that drift.",
      },
      {
        q: "Does it keep running in a background tab?",
        a: "Browsers slow down timers in background tabs, so keep the page in view for the steadiest click.",
      },
    ],
  },
  tuner: {
    id: "tuner",
    h1: "Guitar tuner",
    howToHeading: "How to tune your guitar",
    lead: "Tune your guitar with your microphone, or by ear with reference notes for standard tuning (E A D G B E). Works in the browser on phones and computers.",
    howTo: [
      "Press Start tuner and allow microphone access. Nothing is recorded or uploaded; the sound is analysed on your device.",
      "Play one string at a time and let it ring. The tuner shows the nearest note and how many cents sharp or flat it is.",
      "If the needle is left of centre the string is flat: tighten it. Right of centre is sharp: loosen it. Green means within 5 cents.",
      "Or tap a string button to hear its reference note and tune by ear.",
    ],
    shortcuts: [],
    tips: [
      "Tune up to the note: if you go sharp, loosen below the note and come back up. Strings hold their tuning better that way.",
      "Some bands tune to A4 = 432 or 442 Hz; change the reference in the A4 menu.",
      "Use a quiet room; background noise can confuse any microphone tuner.",
    ],
    faq: [
      {
        q: "What are the notes of standard guitar tuning?",
        a: "From the thickest (6th) string to the thinnest (1st): E2, A2, D3, G3, B3, E4.",
      },
      {
        q: "Can I tune other instruments?",
        a: "Yes. The tuner shows the nearest note for any pitch from about 60 Hz to 1200 Hz, which covers ukulele, violin, voice and most of bass guitar except its lowest strings.",
      },
      {
        q: "Why does the tuner not hear my guitar?",
        a: "Check that the browser has microphone permission and that the right microphone is selected in your system settings. On a phone, keep it close to the sound hole.",
      },
    ],
  },
  chords: {
    id: "piano-chords",
    h1: "Piano chord finder",
    howToHeading: "How to use the chord finder",
    lead: "See and hear any chord on the piano: 18 chord types on all 12 roots, with correctly spelled notes, the formula and inversions.",
    howTo: [
      "Choose a root note and a chord type. The keys of the chord light up on the keyboard.",
      "Press Play chord to hear it, or Arpeggio to hear the notes one by one.",
      "Pick an inversion to see the same chord with a different lowest note.",
      "Tap any key to play it.",
    ],
    shortcuts: [],
    tips: [
      "Note names follow the chord's letters: E♭ minor is E♭ G♭ B♭, never D♯ F♯ A♯.",
      "The formula shows each note's distance from the root: 3 is a major third, ♭3 a minor third, ♭7 a minor seventh.",
    ],
    faq: [
      {
        q: "What is the difference between a major and a minor chord?",
        a: "Both stack a third and a fifth on the root. A major chord uses a major third (1 – 3 – 5); a minor chord lowers the third by a half step (1 – ♭3 – 5).",
      },
      {
        q: "What is an inversion?",
        a: "The same chord with a note other than the root at the bottom. C major in first inversion is E G C.",
      },
    ],
  },
  scales: {
    id: "scales",
    h1: "Music scale finder",
    howToHeading: "How to use the scale finder",
    lead: "Find the notes of any scale on any root: major, the three minors, pentatonics, blues and all seven modes, shown on a piano and played aloud.",
    howTo: [
      "Choose a root note and a scale. Every key in the scale lights up across two octaves.",
      "Press Play up or Play down to hear the scale one note at a time.",
      "Read the step pattern (W = whole step, H = half step) to see how the scale is built.",
    ],
    shortcuts: [],
    tips: [
      "Every major scale has the step pattern W W H W W W H.",
      "The minor pentatonic is a great first scale for improvising over blues and rock.",
    ],
    faq: [
      {
        q: "What notes are in the C major scale?",
        a: "C D E F G A B. It is the only major scale with no sharps or flats.",
      },
      {
        q: "What is a mode?",
        a: "A scale built by starting the major scale on a different degree. D Dorian uses the notes of C major starting from D.",
      },
    ],
  },
} satisfies Record<string, InstrumentGuide>;
