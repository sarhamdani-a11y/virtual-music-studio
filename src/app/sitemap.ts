import type { MetadataRoute } from "next";
import { instruments, tools } from "@/config/catalog";
import { sitemapRoutes } from "@/config/routes";
import { absoluteUrl } from "@/lib/seo/metadata";

/**
 * Lists only live, indexable pages. Planned pages are added automatically
 * when their status changes to "live" in the registry or catalogue.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = sitemapRoutes().map((route) => route.path);
  const catalogPages = [...instruments, ...tools].filter((item) => item.status === "live").map((item) => item.path);

  return Array.from(new Set([...pages, ...catalogPages])).map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
