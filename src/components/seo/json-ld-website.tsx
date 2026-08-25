import { getSiteSettings, SITE_URL } from "@/lib/seo";
import { cleanLd, renderLdScript, type JsonLd } from "./_helpers";

/**
 * Build the raw WebSite + Organization JSON-LD object.
 * Exported so it can be combined with other schemas on the same page
 * (e.g. embedded in a `@graph` array alongside Article / BreadcrumbList).
 */
export async function buildWebsiteLd(): Promise<JsonLd> {
  const settings = await getSiteSettings();

  const siteName = settings?.siteName || "The Editorial";
  const description =
    settings?.siteDescription ||
    "Independent reporting and analysis across business, finance, technology, career and lifestyle.";

  // socialLinks is stored as a JSON string on SiteSettings — parse defensively.
  let social: Record<string, string> = {};
  if (settings?.socialLinks) {
    try {
      social = JSON.parse(settings.socialLinks) as Record<string, string>;
    } catch {
      social = {};
    }
  }
  const sameAs = Object.values(social).filter((v): v is string => Boolean(v));

  const organization: JsonLd = cleanLd({
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: siteName,
    url: SITE_URL,
    description,
    logo: settings?.logo || undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  });

  const website: JsonLd = cleanLd({
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: siteName,
    description,
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  });

  return {
    "@context": "https://schema.org",
    "@graph": [organization, website],
  };
}

/**
 * Server component that renders the WebSite + Organization JSON-LD.
 * Drop into the root layout (or homepage) once.
 */
export async function JsonLdWebsite() {
  const data = await buildWebsiteLd();
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={renderLdScript(data)}
    />
  );
}
