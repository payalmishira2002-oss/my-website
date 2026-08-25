import { SITE_URL, articleUrl } from "@/lib/seo";
import { cleanLd, renderLdScript, type JsonLd } from "./_helpers";

type ArticleAuthor = {
  displayName?: string | null;
  slug?: string | null;
  user?: { name?: string | null } | null;
};

type ArticleCategory = {
  slug?: string | null;
  name?: string | null;
};

/**
 * Minimal article shape this component needs.
 * Accepts the full ArticleWithRelations from @/lib/queries but
 * doesn't require it, so it can be used with lightweight selects too.
 */
export type ArticleLdInput = {
  title: string;
  slug: string;
  excerpt?: string | null;
  featuredImage?: string | null;
  publishedAt?: Date | string | null;
  updatedAt?: Date | string | null;
  author?: ArticleAuthor | null;
  category?: ArticleCategory | null;
};

function toAbsolute(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `${SITE_URL}${url}`;
  return `${SITE_URL}/${url}`;
}

function toIso(d: Date | string | null | undefined): string | undefined {
  if (!d) return undefined;
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

/**
 * Build the raw Article JSON-LD object.
 */
export function buildArticleLd(article: ArticleLdInput): JsonLd {
  const url = articleUrl(article);

  const authorName =
    article.author?.displayName ||
    article.author?.user?.name ||
    undefined;
  const authorUrl = article.author?.slug
    ? `${SITE_URL}/author/${article.author.slug}`
    : undefined;

  const author: JsonLd | undefined = authorName
    ? cleanLd({
        "@type": "Person",
        name: authorName,
        url: authorUrl,
      })
    : undefined;

  const image = toAbsolute(article.featuredImage);

  return cleanLd({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt || undefined,
    image: image ? [image] : undefined,
    datePublished: toIso(article.publishedAt),
    dateModified: toIso(article.updatedAt),
    author: author,
    publisher: {
      "@id": `${SITE_URL}/#organization`,
      name: "The Editorial",
      ...(image
        ? { logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.svg` } }
        : {}),
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    articleSection: article.category?.name || undefined,
  });
}

/**
 * Server component that renders Article JSON-LD.
 */
export function JsonLdArticle({ article }: { article: ArticleLdInput }) {
  const data = buildArticleLd(article);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={renderLdScript(data)}
    />
  );
}
