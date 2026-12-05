/**
 * Public environment access.
 *
 * Only NEXT_PUBLIC_* values may be read here: this module is imported by
 * client code. Server-only secrets (payment and webhook keys, from Phase 3)
 * must be read only in modules that `import "server-only"`.
 *
 * NEXT_PUBLIC_* values are inlined at build time, so they must be referenced
 * with literal property names (no dynamic lookups).
 */

export interface PublicSupabaseEnv {
  url: string;
  publishableKey: string;
}

/**
 * Returns the public Supabase settings, or null when they are not configured.
 * The app still builds and serves public pages without Supabase; account
 * features then show a clear "not configured" state instead of failing.
 */
export function getPublicSupabaseEnv(): PublicSupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
      return null;
    }
  } catch {
    return null;
  }
  return { url, publishableKey };
}

export const isSupabaseConfigured = (): boolean => getPublicSupabaseEnv() !== null;
