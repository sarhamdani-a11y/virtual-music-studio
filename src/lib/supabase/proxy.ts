import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseEnv } from "@/lib/env";

/** Routes that require a signed-in user. Checked again on the server in each page. */
export const PROTECTED_PREFIXES = ["/dashboard", "/settings"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Refreshes the Supabase session cookie and performs an optimistic redirect
 * for protected routes. This is NOT the authorization boundary: every
 * protected page and action re-verifies the user server-side, and RLS
 * enforces data access in the database.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const env = getPublicSupabaseEnv();
  let response = NextResponse.next({ request });

  if (!env) {
    if (isProtectedPath(request.nextUrl.pathname)) {
      return redirectToLogin(request, response);
    }
    return response;
  }

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, cacheHeaders) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(cacheHeaders ?? {})) response.headers.set(key, value);
      },
    },
  });

  // Do not run code between client creation and getClaims(): it refreshes the session.
  const { data, error } = await supabase.auth.getClaims();
  const signedIn = !error && Boolean(data?.claims?.sub);

  if (!signedIn && isProtectedPath(request.nextUrl.pathname)) {
    return redirectToLogin(request, response);
  }

  return response;
}

function redirectToLogin(request: NextRequest, carry: NextResponse): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", request.nextUrl.pathname);
  const redirect = NextResponse.redirect(url);
  // Keep any refreshed cookies and cache headers so the session is not lost.
  for (const cookie of carry.cookies.getAll()) redirect.cookies.set(cookie);
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = carry.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}
