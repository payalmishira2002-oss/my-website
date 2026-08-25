import type { Metadata } from "next";
import { db } from "@/lib/db";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://the-editorial.example.com";

let cachedSettings: Awaited<ReturnType<typeof db.siteSettings.findUnique>> | null = null;
let cacheTime = 0;
const CACHE_TTL = 60_000; // 1 min

export async function getSiteSettings() {
  const now = Date.now();
  if (cachedSettings && now - cacheTime < CACHE_TTL) return cachedSettings;
  cachedSettings = await db.siteSettings.findUnique({ where: { id: "singleton" } });
  cacheTime = now;
  return cachedSettings;
}

export function buildMetadata(opts: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  type?: "website" | "article";
  publishedTime?: Date | string;
  modifiedTime?: Date | string;
  authors?: string[];
  tags?: string[];
  noindex?: boolean;
}): Metadata {
  const url = opts.path ? `${SITE_URL}${opts.path}` : SITE_URL;
  const image = opts.image || "/og-default.png";
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url,
      siteName: "The Editorial",
      images: [{ url: image, width: 1200, height: 630, alt: opts.title }],
      type: opts.type || "website",
      ...(opts.type === "article"
        ? {
            publishedTime: opts.publishedTime as any,
            modifiedTime: opts.modifiedTime as any,
            authors: opts.authors,
            tags: opts.tags,
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [image],
    },
    ...(opts.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatRelative(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  return formatDateTime(d);
}

export function formatNumber(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + "k";
  return (n / 1_000_000).toFixed(1) + "M";
}

// ---------------- URL builders ----------------
// Used by sitemap, canonical URLs, JSON-LD, and social share links.
// Kept here so server + client can build the same URL shape.

type ArticleLike = { slug: string; category?: { slug: string } | null };
type CategoryLike = { slug: string; parent?: { slug: string } | null };

/**
 * Build the public canonical URL for an article:
 * `${SITE_URL}/${category.slug}/${article.slug}`
 */
export function articleUrl(article: ArticleLike): string {
  const categorySlug = article.category?.slug;
  if (!categorySlug) return `${SITE_URL}/article/${article.slug}`;
  return `${SITE_URL}/${categorySlug}/${article.slug}`;
}

/**
 * Build the public canonical URL for a category (handles nested children):
 * - top-level: `${SITE_URL}/${slug}`
 * - child:     `${SITE_URL}/${parent.slug}/${slug}`
 */
export function categoryUrl(category: CategoryLike): string {
  const parentSlug = category.parent?.slug;
  if (!parentSlug) return `${SITE_URL}/${category.slug}`;
  return `${SITE_URL}/${parentSlug}/${category.slug}`;
}

/**
 * Build the public URL for an author profile page.
 */
export function authorUrl(slug: string): string {
  return `${SITE_URL}/author/${slug}`;
}
