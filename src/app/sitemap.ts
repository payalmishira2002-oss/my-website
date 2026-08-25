import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { SITE_URL, articleUrl, categoryUrl } from "@/lib/seo";

/**
 * Dynamic sitemap for The Editorial.
 *
 * Includes:
 *  - Homepage
 *  - Top-level categories      /{slug}                       (priority 0.8)
 *  - Subcategories             /{parentSlug}/{childSlug}     (priority 0.7)
 *  - Published articles        /{categorySlug}/{articleSlug} (priority 0.7, lastModified = updatedAt)
 *  - Author profiles           /author/{slug}                (priority 0.6)
 *  - Static legal/info pages   /about, /contact, …           (priority 0.3)
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const [categories, articles, authors] = await Promise.all([
    db.category.findMany({
      where: { status: "ACTIVE" },
      orderBy: { sortOrder: "asc" },
      include: {
        parent: { select: { slug: true } },
        children: {
          where: { status: "ACTIVE" },
          orderBy: { sortOrder: "asc" },
          select: { id: true, slug: true, updatedAt: true, parent: { select: { slug: true } } },
        },
      },
    }),
    db.article.findMany({
      where: { status: "PUBLISHED" },
      select: {
        slug: true,
        updatedAt: true,
        publishedAt: true,
        category: { select: { slug: true } },
      },
      orderBy: { publishedAt: "desc" },
    }),
    db.author.findMany({
      where: { status: "ACTIVE" },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const entries: MetadataRoute.Sitemap = [];

  // Homepage
  entries.push({
    url: SITE_URL,
    lastModified: now,
    changeFrequency: "hourly",
    priority: 1.0,
  });

  // Static legal / info pages
  const staticPages: { path: string; updatedAt?: Date }[] = [
    { path: "/about" },
    { path: "/contact" },
    { path: "/privacy-policy" },
    { path: "/terms" },
    { path: "/cookie-policy" },
    { path: "/editorial-policy" },
    { path: "/write-for-us" },
    { path: "/search" },
  ];
  for (const p of staticPages) {
    entries.push({
      url: `${SITE_URL}${p.path}`,
      lastModified: p.updatedAt ?? now,
      changeFrequency: "monthly",
      priority: 0.3,
    });
  }

  // Categories (top-level + subcategories)
  for (const cat of categories) {
    if (!cat.parent) {
      entries.push({
        url: categoryUrl(cat),
        lastModified: cat.updatedAt,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
    for (const child of cat.children) {
      entries.push({
        url: categoryUrl(child),
        lastModified: child.updatedAt,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  }

  // Published articles
  for (const a of articles) {
    entries.push({
      url: articleUrl(a),
      lastModified: a.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  // Author profiles
  for (const author of authors) {
    entries.push({
      url: `${SITE_URL}/author/${author.slug}`,
      lastModified: author.updatedAt,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  return entries;
}
