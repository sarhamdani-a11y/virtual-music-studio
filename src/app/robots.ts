import type { MetadataRoute } from "next";
import { disallowedCrawlPaths } from "@/config/routes";
import { absoluteUrl } from "@/lib/seo/metadata";

/**
 * Crawler policy (approved 2026-12-05): search and AI crawlers may read public
 * pages, including GPTBot. Account, auth and API paths are blocked for all.
 * Non-production deployments block everything so previews are never indexed.
 */
export default function robots(): MetadataRoute.Robots {
  const isProduction = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === "production"
    : process.env.ALLOW_INDEXING === "true";

  if (!isProduction) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...disallowedCrawlPaths] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
