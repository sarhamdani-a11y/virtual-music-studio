"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { buttonClasses } from "@/components/ui/Button";

type State = "unknown" | "signed-in" | "signed-out";

/**
 * Account links rendered on the client, so public pages stay fully static.
 * This only chooses which link to show; it grants no access. Protected pages
 * verify the session on the server.
 */
export function AccountNav() {
  const [state, setState] = useState<State>(() => (isSupabaseConfigured() ? "unknown" : "signed-out"));

  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    let active = true;
    supabase.auth
      .getClaims()
      .then(({ data, error }) => {
        if (active) setState(!error && data?.claims?.sub ? "signed-in" : "signed-out");
      })
      .catch(() => {
        if (active) setState("signed-out");
      });
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setState(session ? "signed-in" : "signed-out");
    });
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  if (state === "unknown") {
    // Reserve the space to avoid layout shift while the session is checked.
    return <span className="inline-block h-11 w-24" aria-hidden="true" />;
  }

  if (state === "signed-in") {
    return (
      <Link href="/dashboard" className={buttonClasses("secondary")}>
        Dashboard
      </Link>
    );
  }

  return (
    <Link href="/login" className={buttonClasses("ghost")}>
      Sign in
    </Link>
  );
}
