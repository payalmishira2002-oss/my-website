import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";

export const articlePublicInclude = {
  author: true,
  category: true,
  tags: { include: { tag: true } },
} satisfies Prisma.ArticleInclude;

export type ArticleWithRelations = Prisma.ArticleGetPayload<{ include: typeof articlePublicInclude }>;

export async function getPublishedArticles(opts: {
  take?: number;
  skip?: number;
  categoryId?: string;
  authorId?: string;
  tagId?: string;
  orderBy?: "newest" | "popular" | "trending";
}) {
  const where: Prisma.ArticleWhereInput = { status: "PUBLISHED" };
  if (opts.categoryId) where.categoryId = opts.categoryId;
  if (opts.authorId) where.authorId = opts.authorId;
  if (opts.tagId) where.tags = { some: { tagId: opts.tagId } };

  let orderBy: Prisma.ArticleOrderByWithRelationInput = { publishedAt: "desc" };
  if (opts.orderBy === "popular") orderBy = { viewCount: "desc" };
  if (opts.orderBy === "trending") {
    where.isTrending = true;
    orderBy = { publishedAt: "desc" };
  }

  return db.article.findMany({
    where,
    include: articlePublicInclude,
    orderBy,
    take: opts.take ?? 12,
    skip: opts.skip ?? 0,
  });
}

export async function getFeaturedArticles(take = 5) {
  return db.article.findMany({
    where: { status: "PUBLISHED", isFeatured: true },
    include: articlePublicInclude,
    orderBy: { publishedAt: "desc" },
    take,
  });
}

export async function getTrendingArticles(take = 6) {
  return db.article.findMany({
    where: { status: "PUBLISHED", isTrending: true },
    include: articlePublicInclude,
    orderBy: { publishedAt: "desc" },
    take,
  });
}

export async function getEditorPicks(take = 4) {
  return db.article.findMany({
    where: { status: "PUBLISHED", isEditorPick: true },
    include: articlePublicInclude,
    orderBy: { publishedAt: "desc" },
    take,
  });
}

export async function getMostRead(take = 5) {
  return db.article.findMany({
    where: { status: "PUBLISHED" },
    include: articlePublicInclude,
    orderBy: { viewCount: "desc" },
    take,
  });
}

export async function getLatestArticles(take = 12) {
  return db.article.findMany({
    where: { status: "PUBLISHED" },
    include: articlePublicInclude,
    orderBy: { publishedAt: "desc" },
    take,
  });
}

export async function getArticleBySlug(slug: string) {
  return db.article.findUnique({
    where: { slug },
    include: articlePublicInclude,
  });
}

export async function incrementViewCount(id: string) {
  await db.article.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  }).catch(() => {});
}

export async function getRelatedArticles(article: { categoryId: string; id: string; authorId: string }, take = 4) {
  const [sameCategory, sameAuthor] = await Promise.all([
    db.article.findMany({
      where: { status: "PUBLISHED", categoryId: article.categoryId, NOT: { id: article.id } },
      include: articlePublicInclude,
      orderBy: { publishedAt: "desc" },
      take,
    }),
    db.article.findMany({
      where: { status: "PUBLISHED", authorId: article.authorId, NOT: { id: article.id } },
      include: articlePublicInclude,
      orderBy: { publishedAt: "desc" },
      take,
    }),
  ]);
  // merge, dedupe, take
  const seen = new Set<string>();
  const out: ArticleWithRelations[] = [];
  for (const a of [...sameCategory, ...sameAuthor]) {
    if (!seen.has(a.id)) { seen.add(a.id); out.push(a); }
    if (out.length >= take) break;
  }
  return out;
}

// Find articles that share at least one tag with the given article.
// Complements getRelatedArticles (which uses category + author).
export async function getRelatedByTags(articleId: string, tagIds: string[], take = 4) {
  if (tagIds.length === 0) return [];
  const results = await db.article.findMany({
    where: {
      status: "PUBLISHED",
      NOT: { id: articleId },
      tags: { some: { tagId: { in: tagIds } } },
    },
    include: articlePublicInclude,
    orderBy: { publishedAt: "desc" },
    take: take * 2, // over-fetch to dedupe
  });
  return results.slice(0, take);
}

export async function getActiveCategories() {
  return db.category.findMany({
    where: { status: "ACTIVE" },
    orderBy: { sortOrder: "asc" },
    include: { children: { where: { status: "ACTIVE" }, orderBy: { sortOrder: "asc" } } },
  });
}

export async function getCategoryBySlug(slug: string) {
  return db.category.findUnique({ where: { slug } });
}

export async function getAuthorBySlug(slug: string) {
  return db.author.findUnique({
    where: { slug },
    include: { user: true },
  });
}

export async function getAuthorWithStats(slug: string) {
  const author = await db.author.findUnique({
    where: { slug },
    include: { user: true },
  });
  if (!author) return null;
  const [articleCount, totalViews, categories] = await Promise.all([
    db.article.count({ where: { authorId: author.id, status: "PUBLISHED" } }),
    db.article.aggregate({ where: { authorId: author.id, status: "PUBLISHED" }, _sum: { viewCount: true } }),
    db.article.findMany({
      where: { authorId: author.id, status: "PUBLISHED" },
      select: { category: { select: { id: true, name: true, slug: true } } },
      distinct: ["categoryId"],
    }),
  ]);
  return {
    ...author,
    articleCount,
    totalViews: totalViews._sum.viewCount ?? 0,
    categories: categories.map((c) => c.category),
  };
}

export async function getTagBySlug(slug: string) {
  return db.tag.findUnique({ where: { slug } });
}

export async function searchArticles(
  query: string,
  opts: { take?: number; skip?: number; categoryId?: string; sort?: "newest" | "oldest" | "popular" | "relevance"; maxReadingTime?: number } = {}
) {
  const q = query.trim();
  if (!q) return { results: [], total: 0 };
  const where: Prisma.ArticleWhereInput = {
    status: "PUBLISHED",
    OR: [
      { title: { contains: q } },
      { excerpt: { contains: q } },
      { content: { contains: q } },
    ],
  };
  if (opts.categoryId) where.categoryId = opts.categoryId;
  if (opts.maxReadingTime) where.readingTime = { lte: opts.maxReadingTime };

  let orderBy: Prisma.ArticleOrderByWithRelationInput = { publishedAt: "desc" };
  if (opts.sort === "oldest") orderBy = { publishedAt: "asc" };
  else if (opts.sort === "popular") orderBy = { viewCount: "desc" };

  const [results, total] = await Promise.all([
    db.article.findMany({
      where,
      include: articlePublicInclude,
      orderBy,
      take: opts.take ?? 12,
      skip: opts.skip ?? 0,
    }),
    db.article.count({ where }),
  ]);
  return { results, total };
}

export async function searchAuthors(query: string) {
  const q = query.trim();
  if (!q) return [];
  return db.author.findMany({
    where: {
      status: "ACTIVE",
      OR: [{ displayName: { contains: q } }, { bio: { contains: q } }],
    },
    take: 5,
  });
}

export async function getPopularAuthors(take = 5) {
  const authors = await db.author.findMany({
    where: { status: "ACTIVE" },
    include: {
      articles: {
        where: { status: "PUBLISHED" },
        select: { viewCount: true },
      },
    },
  });
  return authors
    .map((a) => ({
      id: a.id,
      displayName: a.displayName,
      slug: a.slug,
      bio: a.bio,
      profileImage: a.profileImage,
      totalViews: a.articles.reduce((s, x) => s + x.viewCount, 0),
      articleCount: a.articles.length,
    }))
    .sort((a, b) => b.totalViews - a.totalViews)
    .slice(0, take);
}

// Trending tags: tags ordered by article count (published articles only).
export async function getTrendingTags(take = 15) {
  const tags = await db.tag.findMany({
    include: {
      articles: {
        where: { article: { status: "PUBLISHED" } },
        select: { articleId: true },
      },
    },
  });
  return tags
    .map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      count: t.articles.length,
    }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, take);
}

// Dashboard queries
export async function getArticlesByAuthor(authorId: string, opts: { take?: number; skip?: number; status?: string } = {}) {
  const where: Prisma.ArticleWhereInput = { authorId };
  if (opts.status) where.status = opts.status;
  return db.article.findMany({
    where,
    include: { category: true, tags: { include: { tag: true } } },
    orderBy: { updatedAt: "desc" },
    take: opts.take ?? 20,
    skip: opts.skip ?? 0,
  });
}

export async function getAuthorForUser(userId: string) {
  return db.author.findUnique({
    where: { userId },
    include: { user: true },
  });
}

export async function getDashboardStats(role: string, userId?: string, authorId?: string) {
  if (role === "ADMIN") {
    const [users, authors, articles, published, drafts, pending, comments, categories, reports] = await Promise.all([
      db.user.count(),
      db.author.count(),
      db.article.count(),
      db.article.count({ where: { status: "PUBLISHED" } }),
      db.article.count({ where: { status: "DRAFT" } }),
      db.article.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
      db.comment.count(),
      db.category.count(),
      db.report.count({ where: { status: "OPEN" } }),
    ]);
    return { users, authors, articles, published, drafts, pending, comments, categories, reports };
  }
  if (role === "EDITOR") {
    const [pending, underReview, approved, scheduled, published, rejected, reports, comments] = await Promise.all([
      db.article.count({ where: { status: "SUBMITTED" } }),
      db.article.count({ where: { status: "UNDER_REVIEW" } }),
      db.article.count({ where: { status: "APPROVED" } }),
      db.article.count({ where: { status: "SCHEDULED" } }),
      db.article.count({ where: { status: "PUBLISHED" } }),
      db.article.count({ where: { status: "REJECTED" } }),
      db.report.count({ where: { status: "OPEN" } }),
      db.comment.count({ where: { status: "PENDING" } }),
    ]);
    return { pending, underReview, approved, scheduled, published, rejected, reports, comments };
  }
  if (role === "AUTHOR" && authorId) {
    const [total, drafts, submitted, published, rejected, views, likes] = await Promise.all([
      db.article.count({ where: { authorId } }),
      db.article.count({ where: { authorId, status: "DRAFT" } }),
      db.article.count({ where: { authorId, status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
      db.article.count({ where: { authorId, status: "PUBLISHED" } }),
      db.article.count({ where: { authorId, status: "REJECTED" } }),
      db.article.aggregate({ where: { authorId, status: "PUBLISHED" }, _sum: { viewCount: true } }),
      db.article.aggregate({ where: { authorId, status: "PUBLISHED" }, _sum: { likeCount: true } }),
    ]);
    return {
      total,
      drafts,
      submitted,
      published,
      rejected,
      views: views._sum.viewCount ?? 0,
      likes: likes._sum.likeCount ?? 0,
    };
  }
  return {};
}
