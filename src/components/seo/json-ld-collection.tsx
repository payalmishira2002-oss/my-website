import { SITE_URL, articleUrl } from "@/lib/seo";
import { cleanLd, renderLdScript, type JsonLd } from "./_helpers";

type CollectionArticle = {
  slug: string;
  title: string;
  excerpt?: string | null;
  featuredImage?: string | null;
  updatedAt?: Date | string | null;
  publishedAt?: Date | string | null;
  category?: { slug?: string | null } | null;
};

function toAbsolute(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `${SITE_URL}${url}`;
  return `${SITE_URL}/${url}`;
}

/**
 * Build an ItemList JSON-LD object from a list of articles.
 * Useful on category landing pages, search results, tag pages, etc.
 *
 * @param articles  the article list
 * @param name      optional name for the collection (e.g. "Business")
 * @param listUrl   absolute URL of the page hosting the list
 */
export function buildCollectionLd(
  articles: CollectionArticle[],
  opts?: { name?: string; listUrl?: string },
): JsonLd {
  const itemListElement = articles.map((article, i) => {
    const url = articleUrl(article);
    const image = toAbsolute(article.featuredImage);
    return cleanLd({
      "@type": "ListItem",
      position: i + 1,
      url,
      name: article.title,
      description: article.excerpt || undefined,
      image,
    });
  });

  return cleanLd({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: opts?.name,
    url: opts?.listUrl,
    numberOfItems: articles.length,
    itemListElement,
  });
}

/**
 * Server component that renders an ItemList JSON-LD.
 * Renders nothing if the article list is empty.
 */
export function JsonLdCollection({
  articles,
  name,
  listUrl,
}: {
  articles: CollectionArticle[];
  name?: string;
  listUrl?: string;
}) {
  if (!articles || articles.length === 0) return null;
  const data = buildCollectionLd(articles, { name, listUrl });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={renderLdScript(data)}
    />
  );
}
