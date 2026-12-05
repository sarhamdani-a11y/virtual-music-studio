# Instrumora (working name)

Browser-based virtual instruments and online music studio. Play, learn, create and record music without installing software.

> **Status:** Phase 1 (foundation) complete locally. No instruments are playable yet; they ship in Phase 2.
> See [PROJECT_STATUS.md](PROJECT_STATUS.md). The brand name is a working name pending approval ([naming](docs/phase-0/naming.md)).

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Supabase (Postgres + RLS, Auth) · Vercel (hosting) · Cloudflare (DNS, CDN, R2 for samples) · Paddle (payments, Phase 3).

## Quick start

```bash
cp .env.example .env.local   # fill in Supabase values, or leave them empty: public pages still work
npm install
npm run dev                  # http://localhost:3000
```

Without Supabase variables the app runs, and account pages show "Accounts are not available yet in this environment".

## Scripts

| Command                                                       | What it does                                                                    |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `npm run dev`                                                 | Development server                                                              |
| `npm run build` / `npm start`                                 | Production build and server                                                     |
| `npm run lint` / `npm run typecheck` / `npm run format:check` | Static checks                                                                   |
| `npm test`                                                    | Unit tests (Vitest)                                                             |
| `npm run test:db`                                             | RLS and schema tests against a throwaway Postgres database                      |
| `npm run test:e2e`                                            | Playwright smoke tests against the production build (run `npm run build` first) |
| `npm run check:secrets`                                       | Fails if server-only secrets appear in client bundles                           |

## Documentation

[ARCHITECTURE](ARCHITECTURE.md) · [SECURITY](SECURITY.md) · [TESTING](TESTING.md) · [ENVIRONMENT](ENVIRONMENT.md) · [DEPLOYMENT](DEPLOYMENT.md) · [ROADMAP](ROADMAP.md) · [PROJECT_STATUS](PROJECT_STATUS.md) · Phase 0: [naming](docs/phase-0/naming.md), [audio assets](docs/phase-0/audio-assets.md), [keyword map](docs/phase-0/keyword-map.md)
