# Testing

Only results that were actually run are recorded here. "Untested" means untested.

## Suites

| Suite    | Command                             | Scope                                                                                                                                                                                                                                 |
| -------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit     | `npm test`                          | Redirect safety, validation, route registry, sitemap rules, metadata, JSON-LD escaping                                                                                                                                                |
| Database | `npm run test:db`                   | Applies migrations to a throwaway Postgres with a Supabase-compatible shim (`tests/db/fixtures/supabase-shim.sql`) and tests RLS as `anon` and two `authenticated` users                                                              |
| E2E      | `npm run build && npm run test:e2e` | Production build in Chromium desktop and mobile emulation: SEO essentials, no links to planned pages, link integrity, 404, sitemap, robots, headers, noindex, dashboard redirect, server-side form validation, skip link, mobile menu |
| Secrets  | `npm run check:secrets`             | Client bundles free of server-only names, values and secret-shaped strings                                                                                                                                                            |

Local runs without Playwright's browser download: `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome npm run test:e2e`.

## Phase 1 results (2026-12-05, local container)

| Check                                                  | Result                                                                                                                                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint, TypeScript strict, Prettier                    | Pass                                                                                                                                   |
| Unit tests                                             | 36/36 pass                                                                                                                             |
| Database/RLS tests                                     | 27/27 pass. A deliberately broken policy was confirmed to be detectable (mutation check)                                               |
| E2E (Chromium desktop + Pixel 7 emulation)             | 31 pass, 1 skipped by design (mobile-only test on desktop)                                                                             |
| Secret exposure check                                  | Pass                                                                                                                                   |
| Lighthouse (mobile, localhost, indexing-enabled build) | `/`: Perf 98, A11y 100, BP 100, SEO 100. `/tools`: 99/100/100/100. `/login`: 100/100/100, SEO 66 because it is intentionally `noindex` |

Lighthouse on localhost excludes real network latency; re-measure on the deployed preview.

## Not yet tested

- Sign-up, email confirmation, sign-in, password reset and sign-out against a real Supabase project (no project exists yet).
- Firefox, Safari/WebKit and real iOS/Android devices (the CI runs Chromium only in Phase 1; WebKit and Firefox join in Phase 2 with audio).
- CI on GitHub Actions (repository not created yet).

## Phase 2 results (2026-12-05, local container)

| Check                                      | Result                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint, TypeScript strict, Prettier        | Pass                                                                                                                                                                                                                                                                                                                                                           |
| Unit tests                                 | 88/88 pass. New: piano fundamental within 3 cents at 9 notes from A0 to A7, guitar within 8 cents at 8 notes, drum tuning order, spectra alias-free over each instrument's range, keyboard map, MIDI parsing, registry consistency                                                                                                                             |
| Database/RLS tests                         | 27/27 pass (unchanged)                                                                                                                                                                                                                                                                                                                                         |
| E2E (Chromium desktop + Pixel 7 emulation) | 80 pass, 12 skipped by design (keyboard-only tests on mobile). Each instrument is proven to produce sound at the output (meter peak > 0.02), stays silent and downloads no audio before interaction, survives 20 rapid repeats and a ten-note chord, sustain pedal, 88-key range, harmonium Sa/drone, range limits, guitar chords and frets, all ten drum pads |
| Lighthouse (mobile, localhost)             | `/virtual-piano` 99/100/100, `/virtual-guitar` 100/100/100, `/virtual-drums` 100/100/100 (performance/accessibility/best practices)                                                                                                                                                                                                                            |
| Secret exposure check                      | Pass                                                                                                                                                                                                                                                                                                                                                           |

Seen once: a React hydration error (#418) on `/supported-devices` in mobile emulation; 130 repeated runs of every page did not reproduce it. Watching for it in CI.

### Not yet tested (Phase 2)

- Listening quality by a human (synthesised sounds are verified for pitch and level, not for musical taste).
- Firefox, Safari, iOS Safari, Android Chrome on real devices; real MIDI hardware; Bluetooth latency; 30-minute memory soak; measured output latency.

## Phase 2 audio matrix (target)

Per instrument on Chrome, Edge, Firefox, Safari, iOS Safari, Android Chrome: keyboard/pointer/touch input, 20 rapid repeats without clicks, max polyphony without clipping, release and sustain, load-failure retry, 30-minute memory soak, no sample download before interaction, measured output latency.
