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

## Phase 2 audio matrix (to be implemented)

Per instrument on Chrome, Edge, Firefox, Safari, iOS Safari, Android Chrome: keyboard/pointer/touch input, 20 rapid repeats without clicks, max polyphony without clipping, release and sustain, load-failure retry, 30-minute memory soak, no sample download before interaction, measured output latency.
