# Deployment

Nothing is deployed yet. These steps need the owner's accounts; none involve purchases until public launch.

## 1. GitHub

1. Private repository `virtual-music-studio`, default branch `main`.
2. Settings > Code security: enable secret scanning, push protection, Dependabot alerts.
3. Branch protection on `main`: require pull requests, require the `CI` check, no force pushes.

## 2. Supabase (Free plan for development)

1. Create a project in the region closest to most users (US East for the primary US/UK/EU audience is a reasonable default).
2. Apply migrations: `npx supabase link --project-ref <ref>` then `npx supabase db push` (or paste the SQL in the SQL editor for the first run).
3. Authentication > URL configuration: Site URL = deployment URL; add preview URLs to redirect allow-list.
4. Authentication > Email templates: point links at the confirm route, e.g. confirm sign-up:
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
   and reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/update-password`.
5. Configure custom SMTP (transactional email provider) before real users: the built-in mailer is for development and heavily rate-limited.
6. Apply the settings in SECURITY.md (password policy, rate limits, MFA, CAPTCHA).
7. Upgrade to Pro ($25/month) before public launch for backups and no auto-pause (approved).

## 3. Vercel (Hobby for private development, Pro at launch)

1. Import the GitHub repository. Framework preset: Next.js. Node 22.
2. Add environment variables from ENVIRONMENT.md for Production and Preview.
3. Previews are automatically not indexed (`robots.txt` disallows all unless `VERCEL_ENV=production`).
4. Switch to Pro before public launch (Hobby terms forbid commercial use). Set spend limits and alerts.

## 4. Cloudflare (Free plan)

1. Add the domain once the name is approved and purchased (purchase needs owner approval).
2. DNS records per Vercel's domain instructions. Keep proxy settings as Vercel recommends for its domains.
3. R2 bucket for samples with a custom domain (Phase 2), long cache headers, CORS limited to the site origin.

## Rollback

Vercel keeps previous deployments: promote the last good deployment. Database changes are forward-only migrations; write a new migration to revert, and take a backup (Pro) before risky ones.
