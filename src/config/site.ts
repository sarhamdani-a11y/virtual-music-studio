/**
 * Central brand and site configuration.
 *
 * `name` is a WORKING NAME until the owner approves a final brand
 * (see docs/phase-0/naming.md). Change it here only; nothing else hard-codes it.
 */
export const siteConfig = {
  name: "Instrumora",
  isWorkingName: true,
  tagline: "Play, learn and create music in your browser",
  description:
    "Play virtual instruments with your keyboard, mouse or touchscreen, learn music theory and record your own music online. No downloads.",
  /** Canonical origin. Set NEXT_PUBLIC_SITE_URL per environment. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  locale: "en",
  /** Public social profiles. Leave empty until the accounts exist: never link to profiles we do not own. */
  sameAs: [] as string[],
} as const;

export type SiteConfig = typeof siteConfig;
