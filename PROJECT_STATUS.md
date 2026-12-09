# Project status

_Last updated: 2026-12-05_

**Current phase:** 2 complete in code: instruments merged (PR 2); tools (metronome, tuner, chord finder, scale finder) in review (PR 9). Next: real-device and listening tests, then Phase 3 (recording, cloud saves, Pro billing).

## Done

- Phase 0 deliverables: plan approved; [naming shortlist](docs/phase-0/naming.md); [sample licences](docs/phase-0/audio-assets.md); [keyword map](docs/phase-0/keyword-map.md).
- Phase 1: Next.js 16 app, design tokens (light/dark), header/footer/nav from route registry, home and hub pages, about page, sign-up/sign-in/reset/update password/sign-out, dashboard, Supabase schema with RLS, sitemap/robots/metadata/JSON-LD, security headers, CI workflow, Dependabot. Results in [TESTING.md](TESTING.md).

- Phase 2: audio engine; piano (88 keys, sustain, velocity), guitar (10 chords, strums, fretboard), drums (10 pads), flute, violin, harmonium (sargam, any Sa, drone); computer keyboard, multi-touch and Web MIDI input; instrument pages with guides and WebApplication JSON-LD; `/supported-devices`; `/audio-licensing`. All sounds synthesised by our own code (see ARCHITECTURE.md).

## Phase 3 progress

- Recorder (PR for branch `phase-3-recorder`): Record, play back, Discard and Download WAV on all six instruments. Captures the master output in the browser through an AudioWorklet; nothing is uploaded. Limit 10 minutes per take.
- Supabase project created (URL in ENVIRONMENT.md); owner to run the setup SQL, update email templates and connect Vercel.
- Still to do: cloud saves with quotas, Paddle sandbox, entitlements, account deletion/export, CAPTCHA.

## Phase 2 still to do

- Listening test of every instrument by the owner, and real-device tests (Firefox, Safari, iPhone, Android).
- Optional: replace synthesised piano with CC0 recorded samples once R2 exists and the files can be downloaded.

## Blocked on owner

1. Review and merge PR 9 (tools).
2. Create a Supabase project (Free) and share the URL and publishable key (not the secret key) so auth can be tested end to end.
3. Choose the brand name from the shortlist.
4. Apply to Paddle (needs the seller-of-record details: sole proprietor or company, and payout account).

## Known issues

- Intermittent React hydration error #418 on static pages (about 1 in 200 loads in tests); not yet root-caused. See TESTING.md.

- See SECURITY.md gaps G-1 to G-5.
- Brand name "Instrumora" is a working name.
