import { expect, test } from "@playwright/test";
import { routes } from "../../src/config/routes";
import { instruments, tools } from "../../src/config/catalog";

const livePublic = routes.filter((r) => r.status === "live" && r.indexable).map((r) => r.path);
const plannedPaths = new Set<string>([
  ...routes.filter((r) => r.status === "planned").map((r) => r.path),
  ...[...instruments, ...tools].filter((i) => i.status === "planned").map((i) => i.path),
]);

test.describe("public pages", () => {
  for (const path of livePublic) {
    test(`${path} renders with SEO essentials`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page).toHaveTitle(/.{10,}/);
      expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(new URL(canonical!).pathname.replace(/\/$/, "") || "/").toBe(path === "/" ? "/" : path);

      for (const script of await page.locator('script[type="application/ld+json"]').allTextContents()) {
        expect(() => JSON.parse(script)).not.toThrow();
      }
      expect(errors).toEqual([]);
    });
  }

  test("never links to pages or instruments that are still in development", async ({ page }) => {
    for (const path of livePublic) {
      await page.goto(path);
      const hrefs = await page
        .locator("a[href^='/']")
        .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
      for (const href of hrefs) expect(plannedPaths.has(href.split(/[?#]/)[0]), `${path} links to ${href}`).toBe(false);
    }
  });

  test("every internal link resolves", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = new Set(
      await page.locator("a[href^='/']").evaluateAll((links) => links.map((a) => a.getAttribute("href")!)),
    );
    for (const href of hrefs) {
      if (href.startsWith("/#")) continue;
      const res = await request.get(href, { maxRedirects: 0 });
      expect([200, 307, 308], href).toContain(res.status());
    }
  });

  test("returns a real 404 for unknown pages", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  });
});

test.describe("crawling and security", () => {
  test("sitemap lists only live pages", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => new URL(m[1]).pathname.replace(/\/$/, "") || "/",
    );
    expect(paths.sort()).toEqual([...livePublic].sort());
  });

  test("robots.txt blocks indexing outside production", async ({ request }) => {
    const body = await (await request.get("/robots.txt")).text();
    expect(body).toMatch(/Disallow: \//);
  });

  test("sends security headers", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).toContain("object-src 'none'");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"]).toContain("microphone=(self)");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("account pages are noindex", async ({ page }) => {
    for (const path of ["/login", "/signup", "/forgot-password"]) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    }
  });
});

test.describe("accounts", () => {
  test("redirects signed-out visitors from the dashboard to sign in", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  });

  test("validates the sign-up form on the server with accessible errors", async ({ page }) => {
    await page.goto("/signup");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password").fill("short");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText(/confirm you are 16 or older/)).toBeVisible();
  });
});

test.describe("navigation and accessibility", () => {
  test("first Tab reaches the skip link", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium");
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  });

  test("mobile menu opens and closes", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only");
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Open menu" });
    await toggle.click();
    await expect(
      page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Instruments" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });
});
