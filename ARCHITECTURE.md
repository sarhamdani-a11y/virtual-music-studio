# Architecture

One modular Next.js application plus managed services. All sound is generated in the browser, so server cost scales with accounts and storage, not with notes played.

```
Browser ── public pages (static) ── Cloudflare edge ── Vercel (Next.js: pages, server actions, route handlers)
   │                                                     │
   ├── Supabase (Auth, Postgres with RLS) ◄──────────────┘  (publishable key + user session; RLS decides access)
   ├── Cloudflare R2 (instrument samples, Phase 2)
   └── Paddle hosted checkout (Phase 3) ── signed webhook ──► Vercel route handler
```

## Source layout

| Path                                  | Responsibility                                                                                      |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `src/config/routes.ts`                | Page registry: status (live/planned), SEO copy, primary search intent. Drives nav, footer, sitemap. |
| `src/config/catalog.ts`               | Instruments and tools with release status. Planned items are shown but never linked.                |
| `src/config/site.ts`                  | Brand name, URL, description. The only place the brand name lives.                                  |
| `src/app/(site)/`                     | Public and account pages sharing the header/footer layout.                                          |
| `src/app/actions/auth.ts`             | Server actions for sign-up, sign-in, sign-out, password reset.                                      |
| `src/app/auth/confirm/route.ts`       | Email link verification (token hash flow).                                                          |
| `src/lib/supabase/`                   | Browser, server and proxy Supabase clients (`@supabase/ssr`).                                       |
| `src/lib/auth/`                       | Data access layer (`getCurrentUser`, `requireUser`), validation, safe redirects.                    |
| `src/lib/seo/`                        | Metadata builder, JSON-LD builders with escaping.                                                   |
| `src/proxy.ts`                        | Session refresh and optimistic redirect, only on account routes.                                    |
| `supabase/migrations/`                | Schema, RLS policies, functions.                                                                    |
| `tests/unit`, `tests/db`, `tests/e2e` | Unit, database (RLS) and browser tests.                                                             |

Planned modules (not yet present): `src/lib/billing` with a provider interface and Paddle adapter, `src/lib/entitlements` (Phase 3).

## Audio engine (Phase 2)

`src/lib/audio/`:

| Module         | Role                                                                                                                                                                                                                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine.ts`    | One `AudioContext` per page, created on the first user gesture. Bus: instruments → dry + convolution reverb → master gain → limiter → speakers, with an analyser for the level meter. Sets `navigator.audioSession.type = "playback"` on iOS 17+ so the silent switch does not mute it.                                                              |
| `render/*.ts`  | Pure functions that render sounds into `Float32Array`s: additive piano with inharmonicity and hammer noise, Karplus-Strong guitar, synthesised drums. Deterministic and unit-tested for pitch in Node.                                                                                                                                               |
| `spectra.ts`   | Pitch-dependent harmonic spectra (flute, violin body resonances, harmonium reed formants) used as `PeriodicWave`s.                                                                                                                                                                                                                                   |
| `instruments/` | `VoicePool` (held notes, sustain pedal, polyphony limit, voice stealing), `SampledInstrument` (buffer playback with repitching from the nearest root: the same path recorded samples will use), `SustainedInstrument` (oscillators, envelope, vibrato, breath/bow noise), `Guitar` (per-string voices, strums), `DrumKit` (one-shots, hi-hat choke). |
| `input/`       | Computer-keyboard map by `KeyboardEvent.code` (layout independent) and Web MIDI (note on/off, velocity, CC64 sustain, hot-plug).                                                                                                                                                                                                                     |

UI: `src/components/instruments/` (shared toolbar, meter, keyboard, guitar and drum players, `InstrumentPage` layout). Content for guides is in `src/content/instruments.ts`; the sound-source register shown on `/audio-licensing` is `src/config/audio-assets.ts`.

Why synthesis first: the shortlisted CC0 sample sources could not be downloaded from the build environment, and no sample storage (R2) exists yet. Synthesis has no licensing risk, no download before playing and works offline. Recorded samples can replace a renderer later without changing the instruments, by loading buffers into `SampledInstrument`.

## Key decisions

| ID  | Decision                                                                       | Reason                                                                                                                |
| --- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| A-1 | Public pages are static; account UI in the header is resolved on the client    | Fast pages, CDN caching, low function usage. Access control happens on the server and in RLS, never in this UI.       |
| A-2 | The proxy runs only on account and auth routes                                 | Public pages never pay for a session check.                                                                           |
| A-3 | Pages that read the session render the auth-dependent part inside `<Suspense>` | Required by Cache Components; keeps a static shell.                                                                   |
| A-4 | Route and catalogue registries with `status`                                   | Enforces "no fake functionality": planned pages are unlinked and excluded from the sitemap by code, tested in CI.     |
| A-5 | Supabase publishable key + RLS; no service key in Phase 1                      | Smallest secret surface. The secret key arrives with webhooks in Phase 3, server-only.                                |
| A-6 | `my_plan()` SQL function is the single entitlement source                      | Plan data is only written by the server; the function has no user-id argument, so it cannot leak another user's plan. |
| A-7 | No Vercel-only APIs                                                            | Keeps the Cloudflare Workers fallback possible (portability rule).                                                    |
| A-8 | Zod stays server-side                                                          | Validation runs in server actions; client bundles stay small.                                                         |

## Database

See `supabase/migrations/20261205000000_initial_identity_and_billing.sql`. Tables: `plans`, `profiles`, `user_settings`, `subscriptions`, `payment_events`, `usage_counters`, `audit_logs`. Projects, recordings and storage buckets come in Phase 3.
