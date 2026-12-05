import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/auth/redirect";

describe("safeRedirectPath", () => {
  it("keeps same-site paths with query and hash", () => {
    expect(safeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/settings?tab=audio#midi")).toBe("/settings?tab=audio#midi");
  });

  it.each([
    ["https://evil.example/phish"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["\\\\evil.example"],
    ["javascript:alert(1)"],
    ["dashboard"],
    [""],
    ["   "],
    ["/ok\u0000bad"],
    ["/path\\with-backslash"],
    [`/${"a".repeat(600)}`],
  ])("rejects %j", (input) => {
    expect(safeRedirectPath(input)).toBe("/dashboard");
  });

  it("rejects non-strings and honours the fallback", () => {
    expect(safeRedirectPath(undefined, "/")).toBe("/");
    expect(safeRedirectPath(42, "/")).toBe("/");
    expect(safeRedirectPath(null)).toBe("/dashboard");
  });
});
