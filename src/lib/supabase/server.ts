import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicSupabaseEnv } from "@/lib/env";

/**
 * Supabase client bound to the current request's auth cookies, for Server
 * Components, Server Actions and Route Handlers. Uses the publishable key:
 * every query runs as the signed-in user and is filtered by RLS.
 *
 * Returns null when Supabase is not configured.
 */
export async function getServerSupabase(): Promise<SupabaseClient | null> {
  const env = getPublicSupabaseEnv();
  if (!env) return null;

  const cookieStore = await cookies();

  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies. The proxy refreshes the
          // session on account routes, so ignoring this here is safe.
        }
      },
    },
  });
}
