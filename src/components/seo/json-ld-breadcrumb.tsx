import { SITE_URL } from "@/lib/seo";
import { renderLdScript, type JsonLd } from "./_helpers";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

/**
 * Build a raw BreadcrumbList JSON-LD object.
 * Each item's href may be relative ("/business/startups") or absolute.
 * Items without href (the current page) are included without an `item` URL.
 */
export function buildBreadcrumbLd(items: BreadcrumbItem[]): JsonLd {
  const itemListElement = items.map((item, i) => {
    const entry: JsonLd = {
      "@type": "ListItem",
      position: i + 1,
      name: item.label,
    };
    if (item.href) {
      const url = item.href.startsWith("http")
        ? item.href
        : `${SITE_URL}${item.href.startsWith("/") ? "" : "/"}${item.href}`;
      entry.item = url;
    }
    return entry;
  });

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement,
  };
}

/**
 * Server component that renders BreadcrumbList JSON-LD.
 */
export function JsonLdBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  if (!items || items.length === 0) return null;
  const data = buildBreadcrumbLd(items);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={renderLdScript(data)}
    />
  );
}
