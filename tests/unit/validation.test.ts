import { describe, expect, it } from "vitest";
import { signInSchema, signUpSchema, updatePasswordSchema, toFieldErrors } from "@/lib/auth/validation";

describe("signUpSchema", () => {
  const valid = { email: " Player@Example.com ", password: "correct horse 9", ageConfirmed: "on" };

  it("accepts a valid sign-up and normalises the email", () => {
    const result = signUpSchema.safeParse(valid);
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("player@example.com");
  });

  it("requires the age confirmation", () => {
    const result = signUpSchema.safeParse({ ...valid, ageConfirmed: undefined });
    expect(result.success).toBe(false);
    expect(toFieldErrors(result.error!).ageConfirmed).toMatch(/16 or older/);
  });

  it.each([
    ["short1", "too short"],
    ["onlyletterspassword", "no digit"],
    ["1234567890123", "no letter"],
    [`a1${"x".repeat(80)}`, "too long"],
  ])("rejects weak password %j (%s)", (password) => {
    expect(signUpSchema.safeParse({ ...valid, password }).success).toBe(false);
  });

  it("rejects invalid emails", () => {
    expect(signUpSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("does not apply the strength policy at sign-in", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
  it("requires a password", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("updatePasswordSchema", () => {
  it("requires matching passwords", () => {
    const result = updatePasswordSchema.safeParse({ password: "new password 1", confirmPassword: "new password 2" });
    expect(result.success).toBe(false);
    expect(toFieldErrors(result.error!).confirmPassword).toMatch(/do not match/);
  });
});
