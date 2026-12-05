/**
 * Page registry: the single source of truth for public routes.
 *
 * - Navigation, footer, hub listings and sitemap.xml are all generated from it.
 * - A route with status "planned" is never linked or listed in the sitemap,
 *   so the site never advertises a page or feature that does not work yet.
 * - `primaryIntent` records the one search intent the page owns (keyword map),
 *   which prevents two pages from competing for the same query.
 */

export type RouteStatus = "live" | "planned";

export type RouteSection =
  "home" | "instruments" | "studio" | "learn" | "tools" | "pricing" | "company" | "legal" | "account";

export interface SiteRoute {
  path: `/${string}`;
  /** Short label for navigation and cards. */
  label: string;
  /** <title> text, without the brand suffix. */
  title: string;
  /** Meta description, 70 to 160 characters. */
  description: string;
  section: RouteSection;
  status: RouteStatus;
  /** Indexable pages appear in sitemap.xml when live. Account pages never do. */
  indexable: boolean;
  /** Search intent this page targets (one per page). */
  primaryIntent?: string;
  /** Roadmap phase in which the page is expected to ship. */
  phase?: number;
  /** Shown in the main navigation when live. */
  inMainNav?: boolean;
  /** Shown in the footer when live. */
  inFooter?: boolean;
}

export const routes: readonly SiteRoute[] = [
  {
    path: "/",
    label: "Home",
    title: "Play virtual instruments online",
    description:
      "Play piano, guitar, drums and more in your browser with your keyboard, mouse or touchscreen. Learn music and record your own songs online.",
    section: "home",
    status: "live",
    indexable: true,
    primaryIntent: "play musical instruments online",
  },
  {
    path: "/instruments",
    label: "Instruments",
    title: "Virtual instruments you can play online",
    description:
      "Browse the virtual instruments you can play in your browser, from piano and guitar to drums, flute, violin and harmonium.",
    section: "instruments",
    status: "live",
    indexable: true,
    primaryIntent: "virtual instruments online",
    inMainNav: true,
    inFooter: true,
  },
  // Instrument pages (Phase 2). Paths must match src/config/catalog.ts.
  {
    path: "/virtual-piano",
    label: "Piano",
    title: "Virtual piano: play piano online with your keyboard",
    description:
      "Play an 88-key virtual piano online with your computer keyboard, mouse, touchscreen or MIDI keyboard. Free, with sustain pedal and note labels.",
    section: "instruments",
    status: "live",
    indexable: true,
    primaryIntent: "play piano online",
    phase: 2,
  },
  {
    path: "/virtual-guitar",
    label: "Guitar",
    title: "Virtual guitar: play guitar chords online",
    description:
      "Play an acoustic guitar online: strum ten common chords, pick single strings and tap any fret. Works with your keyboard, mouse or touchscreen.",
    section: "instruments",
    status: "live",
    indexable: true,
    primaryIntent: "play guitar online",
    phase: 2,
  },
  {
    path: "/virtual-drums",
    label: "Drums",
    title: "Virtual drums: play a drum kit online",
    description:
      "Play a ten-piece drum kit online with your keyboard, multi-touch or MIDI pads: kick, snare, hi-hats, toms, crash, ride and clap.",
    section: "instruments",
    status: "live",
    indexable: true,
    primaryIntent: "virtual drums online",
    phase: 2,
  },
  {
    path: "/virtual-flute",
    label: "Flute",
    title: "Virtual flute: play flute online",
    description:
      "Play a virtual concert flute online from middle C to C7, with breath and natural vibrato, using your computer keyboard, touchscreen or MIDI.",
    section: "instruments",
    status: "live",
    indexable: true,
    primaryIntent: "virtual flute online",
    phase: 2,
  },
  {
    path: "/virtual-violin",
    label: "Violin",
    title: "Virtual violin: play violin online",
    description:
      "Play bowed violin notes online from G3 to A7 with vibrato and double stops, using your computer keyboard, touchscreen or a MIDI keyboard.",
    section: "instruments",
    status: "live",
    indexable: true,
    primaryIntent: "play violin online",
    phase: 2,
  },
  {
    path: "/virtual-harmonium",
    label: "Harmonium",
    title: "Online harmonium with sargam and drone",
    description:
      "Play an online harmonium with sargam (Sa Re Ga) labels, any Sa and a Sa-Pa drone, for ragas, bhajans and kirtan. Keyboard, touch and MIDI.",
    section: "instruments",
    status: "live",
    indexable: true,
    primaryIntent: "online harmonium",
    phase: 2,
  },
  // Tool pages (Phase 2). Paths must match src/config/catalog.ts.
  {
    path: "/online-metronome",
    label: "Metronome",
    title: "Online metronome with tap tempo and time signatures",
    description:
      "Free online metronome from 20 to 300 BPM with accents, time signatures from 2/4 to 12/8, subdivisions and tap tempo. Sample-accurate timing.",
    section: "tools",
    status: "live",
    indexable: true,
    primaryIntent: "online metronome",
    phase: 2,
  },
  {
    path: "/guitar-tuner",
    label: "Guitar tuner",
    title: "Guitar tuner online with microphone",
    description:
      "Tune your guitar online with your microphone, or by ear with reference notes for standard tuning E A D G B E. Free, nothing is recorded.",
    section: "tools",
    status: "live",
    indexable: true,
    primaryIntent: "guitar tuner online",
    phase: 2,
  },
  {
    path: "/piano-chord-finder",
    label: "Piano chord finder",
    title: "Piano chord finder: see and hear any chord",
    description:
      "Find any piano chord: 18 chord types on all 12 roots, with correctly spelled notes, formulas and inversions, shown on a keyboard and played aloud.",
    section: "tools",
    status: "live",
    indexable: true,
    primaryIntent: "piano chord finder",
    phase: 2,
  },
  {
    path: "/music-scales",
    label: "Scale finder",
    title: "Music scale finder: notes of every scale",
    description:
      "Find the notes of any music scale on any root: major, minor, pentatonic, blues and the seven modes, on a piano keyboard with audio.",
    section: "tools",
    status: "live",
    indexable: true,
    primaryIntent: "music scale finder",
    phase: 2,
  },
  {
    path: "/music-studio",
    label: "Music Studio",
    title: "Online music studio",
    description: "Record, arrange and export music in your browser with a multi-track online music studio.",
    section: "studio",
    status: "planned",
    indexable: true,
    primaryIntent: "online music studio",
    phase: 6,
    inMainNav: true,
    inFooter: true,
  },
  {
    path: "/learn",
    label: "Learn Music",
    title: "Learn music online",
    description:
      "Free beginner guides to piano, guitar, music theory, notes and scales, written to be used alongside the virtual instruments.",
    section: "learn",
    status: "live",
    indexable: true,
    primaryIntent: "learn music online free",
    inMainNav: true,
    inFooter: true,
  },
  {
    path: "/tools",
    label: "Tools",
    title: "Free online music tools",
    description:
      "Free music tools that run in your browser: metronome, guitar tuner, piano chord finder and scale finder.",
    section: "tools",
    status: "live",
    indexable: true,
    primaryIntent: "online music tools",
    inMainNav: true,
    inFooter: true,
  },
  {
    path: "/pricing",
    label: "Pricing",
    title: "Pricing",
    description: "Compare the Free and Pro plans and choose monthly or annual billing.",
    section: "pricing",
    status: "planned",
    indexable: true,
    phase: 3,
    inMainNav: true,
    inFooter: true,
  },
  {
    path: "/about",
    label: "About",
    title: "About us",
    description: "Why we are building a browser-based music studio, what works today and what is planned next.",
    section: "company",
    status: "live",
    indexable: true,
    inMainNav: true,
    inFooter: true,
  },
  {
    path: "/help",
    label: "Help",
    title: "Help center",
    description: "Answers about supported browsers, audio setup, MIDI devices, accounts and billing.",
    section: "company",
    status: "planned",
    indexable: true,
    phase: 4,
    inMainNav: true,
    inFooter: true,
  },
  {
    path: "/supported-devices",
    label: "Supported devices",
    title: "Supported browsers and devices",
    description:
      "Which browsers, phones, tablets and MIDI keyboards work with the virtual instruments, and known limitations.",
    section: "company",
    status: "live",
    indexable: true,
    primaryIntent: "can I use virtual instruments on my phone",
    phase: 2,
    inFooter: true,
  },
  // Legal pages ship only once they describe the real business, data flows and payment terms (Phase 4).
  {
    path: "/privacy",
    label: "Privacy Policy",
    title: "Privacy policy",
    description: "How we collect, use, store and delete personal data.",
    section: "legal",
    status: "planned",
    indexable: true,
    phase: 4,
    inFooter: true,
  },
  {
    path: "/terms",
    label: "Terms of Service",
    title: "Terms of service",
    description: "The terms that apply when you use the service.",
    section: "legal",
    status: "planned",
    indexable: true,
    phase: 4,
    inFooter: true,
  },
  {
    path: "/cookies",
    label: "Cookie Policy",
    title: "Cookie policy",
    description: "Which cookies and similar technologies we use, and how to control them.",
    section: "legal",
    status: "planned",
    indexable: true,
    phase: 4,
    inFooter: true,
  },
  {
    path: "/audio-licensing",
    label: "Audio licensing",
    title: "Copyright and audio licensing",
    description: "Where our instrument sounds come from, their licences, and how you may use your recordings.",
    section: "legal",
    status: "live",
    indexable: true,
    phase: 2,
    inFooter: true,
  },
  {
    path: "/refunds",
    label: "Refunds",
    title: "Refund and cancellation policy",
    description: "How cancellations and refunds work for paid plans.",
    section: "legal",
    status: "planned",
    indexable: true,
    phase: 4,
    inFooter: true,
  },
  // Account routes: functional, never indexed.
  {
    path: "/login",
    label: "Sign in",
    title: "Sign in",
    description: "Sign in to your account.",
    section: "account",
    status: "live",
    indexable: false,
  },
  {
    path: "/signup",
    label: "Create account",
    title: "Create an account",
    description: "Create a free account to save your settings and recordings.",
    section: "account",
    status: "live",
    indexable: false,
  },
  {
    path: "/forgot-password",
    label: "Reset password",
    title: "Reset your password",
    description: "Request a password reset link.",
    section: "account",
    status: "live",
    indexable: false,
  },
  {
    path: "/update-password",
    label: "Choose a new password",
    title: "Choose a new password",
    description: "Set a new password for your account.",
    section: "account",
    status: "live",
    indexable: false,
  },
  {
    path: "/dashboard",
    label: "Dashboard",
    title: "Dashboard",
    description: "Your account dashboard.",
    section: "account",
    status: "live",
    indexable: false,
  },
] as const;

export function getRoute(path: string): SiteRoute {
  const route = routes.find((r) => r.path === path);
  if (!route) {
    throw new Error(`Route "${path}" is not registered in src/config/routes.ts`);
  }
  return route;
}

export const liveRoutes = (): SiteRoute[] => routes.filter((r) => r.status === "live");

export const mainNavRoutes = (): SiteRoute[] => liveRoutes().filter((r) => r.inMainNav);

export const footerRoutes = (section?: RouteSection): SiteRoute[] =>
  liveRoutes().filter((r) => r.inFooter && (section ? r.section === section : true));

export const sitemapRoutes = (): SiteRoute[] => liveRoutes().filter((r) => r.indexable);

/** Paths that must never be crawled. Mirrors the account area and API. */
export const disallowedCrawlPaths = [
  "/dashboard",
  "/settings",
  "/studio/app",
  "/api/",
  "/auth/",
  "/login",
  "/signup",
  "/forgot-password",
  "/update-password",
] as const;
