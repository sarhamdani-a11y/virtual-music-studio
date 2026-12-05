import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { getRoute } from "@/config/routes";

/** Absolute URL for a site path, used for canonicals, Open Graph and JSON-LD. */
export function absoluteUrl(path: string): string {
  if (!path.startsWith("/")) {
    throw new Error(`absoluteUrl expects a path starting with "/", got "${path}"`);
  }
  return path === "/" ? `${siteConfig.url}/` : `${siteConfig.url}${path}`;
}

/**
 * Builds page metadata from the route registry so every page gets a unique
 * title, description and canonical URL. Non-indexable routes get noindex.
 */
export function buildMetadata(path: string, overrides: Partial<Metadata> = {}): Metadata {
  const route = getRoute(path);
  const url = absoluteUrl(route.path);
  const title = route.path === "/" ? `${siteConfig.name}: ${route.title}` : route.title;

  return {
    title: route.path === "/" ? { absolute: title } : title,
    description: route.description,
    alternates: { canonical: url },
    robots:
      route.indexable && route.status === "live" ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      url,
      siteName: siteConfig.name,
      title,
      description: route.description,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: route.description,
    },
    ...overrides,
  };
}
