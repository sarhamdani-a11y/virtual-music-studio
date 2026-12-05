import { describe, expect, it } from "vitest";
import { instruments, tools } from "@/config/catalog";
import {
  routes,
  liveRoutes,
  mainNavRoutes,
  footerRoutes,
  sitemapRoutes,
  getRoute,
  disallowedCrawlPaths,
} from "@/config/routes";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd, serializeJsonLd } from "@/lib/seo/jsonld";
import sitemap from "@/app/sitemap";

describe("route registry", () => {
  it("has unique paths", () => {
    const paths = routes.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("has unique titles and descriptions for indexable pages", () => {
    const indexable = routes.filter((r) => r.indexable);
    expect(new Set(indexable.map((r) => r.title)).size).toBe(indexable.length);
    expect(new Set(indexable.map((r) => r.description)).size).toBe(indexable.length);
  });

  it("keeps meta descriptions within 160 characters", () => {
    for (const route of routes) expect(route.description.length, route.path).toBeLessThanOrEqual(160);
  });

  it("assigns each primary search intent to one page only (no cannibalisation)", () => {
    const intents = [...routes].flatMap((r) => (r.primaryIntent ? [r.primaryIntent] : []));
    expect(new Set(intents).size).toBe(intents.length);
  });

  it("never links planned pages in navigation or footer", () => {
    for (const route of [...mainNavRoutes(), ...footerRoutes()]) expect(route.status).toBe("live");
  });

  it("throws for unregistered paths", () => {
    expect(() => getRoute("/nope")).toThrow(/not registered/);
  });
});

describe("sitemap", () => {
  it("contains only live, indexable pages", () => {
    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    const allowed = new Set<string>([
      ...sitemapRoutes().map((r) => r.path),
      ...[...instruments, ...tools].filter((i) => i.status === "live").map((i) => i.path),
    ]);
    for (const path of urls) expect(allowed.has(path), path).toBe(true);
    for (const path of urls) expect(disallowedCrawlPaths.some((d) => path.startsWith(d))).toBe(false);
  });

  it("excludes every planned route and catalogue item", () => {
    const urls = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
    for (const route of routes.filter((r) => r.status === "planned")) expect(urls.has(route.path)).toBe(false);
    for (const item of [...instruments, ...tools].filter((i) => i.status === "planned"))
      expect(urls.has(item.path)).toBe(false);
  });

  it("includes every live indexable page", () => {
    const urls = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
    for (const route of liveRoutes().filter((r) => r.indexable)) expect(urls.has(route.path)).toBe(true);
  });
});

describe("buildMetadata", () => {
  it("sets canonical and indexing for live public pages", () => {
    const meta = buildMetadata("/instruments");
    expect(meta.alternates?.canonical).toMatch(/\/instruments$/);
    expect(meta.robots).toEqual({ index: true, follow: true });
  });

  it("marks account pages noindex", () => {
    expect(buildMetadata("/dashboard").robots).toEqual({ index: false, follow: false });
    expect(buildMetadata("/login").robots).toEqual({ index: false, follow: false });
  });
});

describe("JSON-LD", () => {
  it("escapes characters that could break out of the script tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script> &  " });
    expect(out).not.toContain("<");
    expect(out).not.toContain(">");
    expect(out).not.toContain("&");
    expect(out).not.toContain(" ");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script> &  ");
  });

  it("builds breadcrumb positions from 1", () => {
    const data = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Tools", path: "/tools" },
    ]);
    expect((data.itemListElement as { position: number }[]).map((i) => i.position)).toEqual([1, 2]);
  });
});
