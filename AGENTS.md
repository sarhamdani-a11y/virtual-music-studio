<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project rules

- Read ARCHITECTURE.md and SECURITY.md before changing structure or anything touching auth, data or headers.
- Never link or list a page or instrument before it works: set `status: "live"` in `src/config/routes.ts` or `src/config/catalog.ts` only after its tests pass.
- Never disable RLS, add `using (true)` write policies, or expose server secrets via `NEXT_PUBLIC_*`.
- Every new table: RLS on, revoke then grant, and tests in `tests/db/`.
- Update PROJECT_STATUS.md and TESTING.md at the end of each phase with real results only.
