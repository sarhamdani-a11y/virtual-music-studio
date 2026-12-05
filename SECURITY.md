# Security

Security model, controls in place, and known gaps. Report vulnerabilities privately to the project owner; do not open public issues for them.

## Controls in place (Phase 1)

| Area                | Control                                                                                                                                                       | Verified by                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Data isolation      | RLS enabled on every table; privileges revoked then granted per table and column; users can only read/write their own rows                                    | `tests/db/rls.test.ts` (27 tests), including a catalog check that every public table has RLS |
| Entitlements        | Users cannot write `subscriptions`, `plans`, `usage_counters`; `my_plan()` derives plan from server-written data only                                         | DB tests: self-upgrade attempts are denied                                                   |
| Payment replay      | `payment_events (provider, event_id)` unique                                                                                                                  | DB test                                                                                      |
| Authentication      | Supabase Auth; server verifies tokens with `getClaims()` (never `getSession()`); protected pages call `requireUser()` server-side                             | E2E: dashboard redirects when signed out                                                     |
| Account enumeration | Same response for existing/non-existing accounts on sign-up, sign-in and reset                                                                                | Code review                                                                                  |
| Open redirects      | `safeRedirectPath()` allows only same-site paths                                                                                                              | Unit tests (11 attack inputs)                                                                |
| Input validation    | Zod schemas in server actions; DB check constraints                                                                                                           | Unit + DB tests                                                                              |
| XSS                 | React escaping; no user HTML; JSON-LD escaped (`<`, `>`, `&`, U+2028/9)                                                                                       | Unit test                                                                                    |
| Headers             | CSP, HSTS, nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy (mic and MIDI self only), COOP                                                  | E2E header test                                                                              |
| Secrets             | Only `NEXT_PUBLIC_SUPABASE_URL` and publishable key reach the browser; CI fails if server-only names/values or secret-shaped strings appear in client bundles | `npm run check:secrets`                                                                      |
| Search exposure     | Account/auth/API paths disallowed in robots and `noindex`; non-production deployments disallow all                                                            | E2E                                                                                          |
| Supply chain        | Lockfile, Dependabot weekly, CI on every PR                                                                                                                   | CI                                                                                           |

## Decisions

- **S-1 CSP without nonces.** Nonces force every page to render dynamically (no static pages, no CDN caching). The CSP therefore allows `'unsafe-inline'` scripts, which Next.js needs for its inline bootstrap. Mitigations: no user-generated HTML anywhere, escaped JSON-LD, strict `object-src`, `base-uri`, `form-action`, `frame-ancestors`. Revisit: nonce-based CSP for authenticated `/studio` routes in Phase 6, or the experimental SRI mode once stable.
- **S-2 Age gate.** Accounts require confirming age 16+ (stored as `profiles.age_confirmed_at`). Playing without an account is open to all.

## Required configuration in Supabase (not in code)

- Enable email confirmations; set minimum password length 10 and leaked-password protection if the plan offers it.
- Review Auth rate limits (Authentication > Rate Limits).
- Enable MFA for every dashboard member; MFA will be required for app admins (Phase 3 admin area).
- Enable CAPTCHA (Cloudflare Turnstile) on sign-up and reset before public launch. **Not yet wired in the UI** (gap G-1).

## Known gaps (tracked)

| ID  | Gap                                                                                             | Planned                                |
| --- | ----------------------------------------------------------------------------------------------- | -------------------------------------- |
| G-1 | No CAPTCHA on auth forms                                                                        | Phase 3, before launch                 |
| G-2 | Auth flows not yet tested end to end against a real Supabase project                            | As soon as the Supabase project exists |
| G-3 | No OWASP ZAP scan yet                                                                           | Phase 4 audit                          |
| G-4 | Storage policies, upload validation, webhook verification                                       | Phase 3 (features do not exist yet)    |
| G-5 | GitHub secret scanning, push protection and branch protection must be enabled on the repository | When the repository is created         |

Automated scans are not proof of security; Phase 4 includes manual authorization testing.
