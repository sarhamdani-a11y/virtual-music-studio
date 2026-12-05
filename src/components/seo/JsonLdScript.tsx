import { serializeJsonLd, type JsonLd } from "@/lib/seo/jsonld";

/** Renders structured data. Input is escaped by serializeJsonLd. */
export function JsonLdScript({ data }: { data: JsonLd | JsonLd[] }) {
  return (
    <script
      type="application/ld+json"
      // Safe: serializeJsonLd escapes <, >, & and line separators.
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
