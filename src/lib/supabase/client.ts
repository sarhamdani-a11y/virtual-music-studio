"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicSupabaseEnv } from "@/lib/env";

let browserClient: SupabaseClient | null = null;

/**
 * Browser Supabase client (publishable key only; RLS decides what it can read).
 * Returns null when Supabase is not configured.
 */
export function getBrowserSupabase(): SupabaseClient | null {
  const env = getPublicSupabaseEnv();
  if (!env) return null;
  browserClient ??= createBrowserClient(env.url, env.publishableKey);
  return browserClient;
}
