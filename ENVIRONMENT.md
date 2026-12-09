# Environment variables

`NEXT_PUBLIC_*` variables are embedded in browser JavaScript at build time. Never put a secret in one. CI fails if a public variable name looks like a secret.

| Variable                                  | Public? | Required     | Purpose                                                                                     |
| ----------------------------------------- | ------- | ------------ | ------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                    | Yes     | Production   | Canonical origin for canonical URLs, sitemap, email links                                   |
| `NEXT_PUBLIC_SUPABASE_URL`                | Yes     | For accounts | Supabase project URL                                                                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`    | Yes     | For accounts | Supabase publishable key (safe in browser; RLS enforces access)                             |
| `NEXT_PUBLIC_SAMPLES_BASE_URL`            | Yes     | Phase 2      | Sample CDN origin; added to CSP `connect-src` and `media-src`                               |
| `ALLOW_INDEXING`                          | No      | No           | `true` allows crawling outside Vercel. On Vercel, only `VERCEL_ENV=production` is indexable |
| `SUPABASE_SECRET_KEY`                     | **No**  | Phase 3      | Server-only, for webhooks and admin jobs                                                    |
| `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET` | **No**  | Phase 3      | Server-only payment credentials                                                             |
| `TEST_DATABASE_ADMIN_URL`                 | No      | Tests        | Superuser URL used by `npm run test:db`                                                     |

Set production values in the Vercel dashboard (Production and Preview separately). Keep `.env.local` out of Git (already ignored). See `.env.example`.

## Project values (not secret)

- Supabase project URL: `https://lveykksiqjwxbkrwwqcc.supabase.co` (created 2026-12-05). The publishable key is set in Vercel, not committed. Never commit or share the secret key or database password.
