"use server";

import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { getServerSupabase } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/auth/redirect";
import {
  forgotPasswordSchema,
  signInSchema,
  signUpSchema,
  toFieldErrors,
  updatePasswordSchema,
  type FieldErrors,
} from "@/lib/auth/validation";

export interface AuthFormState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: FieldErrors;
  /** Echoed back so the form keeps what the user typed. Never includes passwords. */
  email?: string;
}

const NOT_CONFIGURED: AuthFormState = {
  status: "error",
  message: "Accounts are not available yet in this environment.",
};

const GENERIC_FAILURE = "Something went wrong. Please try again in a moment.";

function formString(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === "string" ? value : undefined;
}

function confirmUrl(next: string): string {
  return `${siteConfig.url}/auth/confirm?next=${encodeURIComponent(next)}`;
}

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = formString(formData, "email");
  const parsed = signUpSchema.safeParse({
    email,
    password: formString(formData, "password"),
    ageConfirmed: formString(formData, "ageConfirmed"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), email };
  }

  const supabase = await getServerSupabase();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: confirmUrl("/dashboard"),
      // Read by the handle_new_user trigger to record the age confirmation time.
      data: { age_confirmed: true },
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return {
        status: "error",
        fieldErrors: { password: "Choose a stronger password that has not appeared in data breaches." },
        email,
      };
    }
    if (error.status === 429) {
      return { status: "error", message: "Too many attempts. Please wait a few minutes and try again.", email };
    }
    // Do not reveal whether the email is already registered.
    if (error.code !== "user_already_exists" && error.code !== "email_exists") {
      console.error("[auth] sign-up failed", { code: error.code, status: error.status });
      return { status: "error", message: GENERIC_FAILURE, email };
    }
  }

  return {
    status: "success",
    message: `If ${parsed.data.email} can be registered, we've sent a confirmation link to it. Open it to activate your account.`,
  };
}

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = formString(formData, "email");
  const parsed = signInSchema.safeParse({ email, password: formString(formData, "password") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), email };
  }

  const supabase = await getServerSupabase();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.status === 429) {
      return { status: "error", message: "Too many sign-in attempts. Please wait a few minutes and try again.", email };
    }
    // One message for unknown email, wrong password and unconfirmed email: prevents account enumeration.
    return {
      status: "error",
      message: "Email or password is incorrect, or the email address has not been confirmed yet.",
      email,
    };
  }

  redirect(safeRedirectPath(formString(formData, "next")));
}

export async function signOutAction(): Promise<void> {
  const supabase = await getServerSupabase();
  if (supabase) {
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect("/");
}

export async function forgotPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = formString(formData, "email");
  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), email };
  }

  const supabase = await getServerSupabase();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: confirmUrl("/update-password"),
  });
  if (error?.status === 429) {
    return { status: "error", message: "Too many requests. Please wait a few minutes and try again.", email };
  }
  if (error) {
    console.error("[auth] password reset request failed", { code: error.code, status: error.status });
  }

  // Same response whether or not the account exists.
  return {
    status: "success",
    message: `If an account exists for ${parsed.data.email}, we've sent a link to reset the password.`,
  };
}

export async function updatePasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = updatePasswordSchema.safeParse({
    password: formString(formData, "password"),
    confirmPassword: formString(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  }

  const supabase = await getServerSupabase();
  if (!supabase) return NOT_CONFIGURED;

  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) {
    return { status: "error", message: "Your reset link has expired. Request a new one." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password" || error.code === "same_password") {
      return { status: "error", fieldErrors: { password: "Choose a different, stronger password." } };
    }
    console.error("[auth] password update failed", { code: error.code, status: error.status });
    return { status: "error", message: GENERIC_FAILURE };
  }

  redirect("/dashboard?notice=password-updated");
}
