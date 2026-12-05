/**
 * Validates a post-login redirect target to prevent open redirects.
 * Only same-site absolute paths are allowed; anything else falls back.
 */
export function safeRedirectPath(input: unknown, fallback = "/dashboard"): string {
  if (typeof input !== "string") return fallback;
  const value = input.trim();
  if (value.length === 0 || value.length > 512) return fallback;
  // Must be a single-slash absolute path: blocks "//evil.com", "/\\evil.com" and "https://".
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(value) || value.includes("\\")) return fallback;
  try {
    const parsed = new URL(value, "https://placeholder.invalid");
    if (parsed.origin !== "https://placeholder.invalid") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
