import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

/**
 * Runs only on account and auth routes, so public marketing pages stay
 * static and are never slowed down by a session check.
 */
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/settings/:path*",
    "/login",
    "/signup",
    "/forgot-password",
    "/update-password",
    "/auth/:path*",
  ],
};
