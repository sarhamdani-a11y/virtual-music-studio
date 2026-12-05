import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/auth/redirect";

const ALLOWED_TYPES: readonly EmailOtpType[] = ["signup", "email", "recovery", "email_change"];

/**
 * Email link handler (sign-up confirmation, password recovery, email change).
 * Requires the Supabase email templates to link to:
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=<type>&next=<path>
 * See DEPLOYMENT.md.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const fallbackNext = type === "recovery" ? "/update-password" : "/dashboard";
  const next = safeRedirectPath(searchParams.get("next"), fallbackNext);

  const failure = new URL("/login", request.nextUrl.origin);
  failure.searchParams.set("error", "link-invalid");

  if (!tokenHash || !type || !ALLOWED_TYPES.includes(type) || tokenHash.length > 512) {
    return NextResponse.redirect(failure);
  }

  const supabase = await getServerSupabase();
  if (!supabase) return NextResponse.redirect(failure);

  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    return NextResponse.redirect(failure);
  }

  return NextResponse.redirect(new URL(next, request.nextUrl.origin));
}
