import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import {
  getArticleBySlug,
  getCategoryBySlug,
  getRelatedArticles,
  getRelatedByTags,
  incrementViewCount,
  getActiveCategories,
} from "@/lib/queries";
import { renderMarkdown, extractToc } from "@/lib/markdown";
import { parseJson } from "@/lib/json";
import { calculateReadingTime } from "@/lib/reading-time";
import { buildMetadata, formatDateTime, formatNumber, SITE_URL, getSiteSettings } from "@/lib/seo";
import { getCurrentUser } from "@/lib/session";
import { ArticleCard } from "@/components/article/article-card";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";
import { ArticleActions } from "@/components/article/article-actions";
import { CommentsSection } from "@/components/article/comments-section";
import { ReadingProgress } from "@/components/article/reading-progress";
import { TableOfContents } from "@/components/article/table-of-contents";
import { JsonLdArticle, JsonLdBreadcrumb, JsonLdFaq } from "@/components/seo";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Clock, Eye, Calendar, RefreshCw, Lightbulb, BookOpen, Quote } from "lucide-react";
import { ArticleEngagementTracker } from "@/components/article/engagement-tracker";

// Resolve the slug segments: could be
//   [category]                       -> category listing page
//   [category]/[article]             -> article in top-level category
//   [parent]/[child]                 -> subcategory listing page
//   [parent]/[child]/[article]       -> article in subcategory
async function resolveSlug(segments: string[]) {
  if (segments.length === 1) {
    const cat = await getCategoryBySlug(segments[0]);
    return cat ? { type: "category" as const, category: cat } : null;
  }
  if (segments.length === 2) {
    // try article first (category/article)
    const article = await getArticleBySlug(segments[1]);
    if (article && article.category.slug === segments[0]) {
      return { type: "article" as const, article };
    }
    // else subcategory
    const child = await getCategoryBySlug(segments[1]);
    if (child && child.parentId) {
      const parent = await db.category.findUnique({ where: { id: child.parentId } });
      if (parent && parent.slug === segments[0]) {
        return { type: "category" as const, category: child, parent };
      }
    }
    return null;
  }
  if (segments.length === 3) {
    const article = await getArticleBySlug(segments[2]);
    if (article) {
      const cat = article.category;
      if (cat.parentId) {
        const parent = await db.category.findUnique({ where: { id: cat.parentId } });
        if (parent && parent.slug === segments[0] && cat.slug === segments[1]) {
          return { type: "article" as const, article };
        }
      }
    }
    return null;
  }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveSlug(slug);
  if (!resolved) return buildMetadata({ title: "Not found", noindex: true });

  if (resolved.type === "article") {
    const a = resolved.article;
    return buildMetadata({
      title: a.seoTitle || a.title,
      description: a.seoDescription || a.excerpt || "",
      path: `/${a.category.slug}/${a.slug}`,
      image: a.ogImage || a.featuredImage || undefined,
      type: "article",
      publishedTime: a.publishedAt || undefined,
      modifiedTime: a.updatedAt,
      authors: [a.author.displayName],
      tags: a.tags.map((t) => t.tag.name),
    });
  }

  const c = resolved.category;
  return buildMetadata({
    title: c.seoTitle || c.name,
    description: c.seoDescription || c.description || `Read the latest ${c.name} coverage on The Editorial.`,
    path: resolved.parent ? `/${resolved.parent.slug}/${c.slug}` : `/${c.slug}`,
  });
}

export default async function SlugPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const resolved = await resolveSlug(slug);
  if (!resolved) notFound();

  if (resolved.type === "category") {
    return <CategoryView category={resolved.category} parent={resolved.parent} />;
  }

  return <ArticleView article={resolved.article} />;
}

// ---------------- Category view ----------------
async function CategoryView({
  category,
  parent,
}: {
  category: Awaited<ReturnType<typeof getCategoryBySlug>> & object;
  parent?: { slug: string; name: string };
}) {
  const allCategories = await getActiveCategories();
  // Aggregate: include this category AND all its descendant subcategories
  const childCategoryIds = allCategories
    .filter((c) => c.parentId === category.id)
    .map((c) => c.id);
  const categoryIds = [category.id, ...childCategoryIds];

  const articles = await db.article.findMany({
    where: { status: "PUBLISHED", categoryId: { in: categoryIds } },
    include: { author: true, category: true, tags: { include: { tag: true } } },
    orderBy: { publishedAt: "desc" },
    take: 12,
  });

  const children = allCategories.filter((c) => c.parentId === category.id);
  const siblings = parent ? allCategories.filter((c) => c.parentId === parent.id && c.id !== category.id) : [];
  const hero = articles[0];
  const rest = articles.slice(1);

  const crumbs = parent
    ? [{ label: parent.name, href: `/${parent.slug}` }, { label: category.name }]
    : [{ label: category.name }];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
      <BreadcrumbNav items={crumbs} />

      <header className="mt-6 border-b border-border pb-6">
        <Badge variant="secondary" className="mb-3">Sector</Badge>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">{category.name}</h1>
        {category.description && (
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground leading-relaxed">{category.description}</p>
        )}
      </header>

      {children.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {children.map((c) => (
            <Link key={c.id} href={`/${parent?.slug || category.slug}/${c.slug}`} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm hover:border-primary hover:text-primary transition-colors">
              {c.name}
            </Link>
          ))}
        </div>
      )}

      {hero && (
        <section className="mt-8">
          <ArticleCard article={hero} variant="horizontal" />
        </section>
      )}

      {rest.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-xl font-bold mb-5">More in {category.name}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}

      {articles.length === 0 && (
        <div className="mt-12 rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">No articles in {category.name} yet. Check back soon.</p>
          <Link href="/" className="mt-4 inline-block text-primary font-medium hover:underline">Back to homepage</Link>
        </div>
      )}

      {siblings.length > 0 && (
        <section className="mt-16 border-t border-border pt-8">
          <h2 className="font-serif text-xl font-bold mb-4">Related sectors</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {siblings.map((s) => (
              <Link key={s.id} href={`/${parent!.slug}/${s.slug}`} className="group rounded-lg border border-border bg-card p-4 lift">
                <h3 className="font-serif font-bold group-hover:text-primary">{s.name}</h3>
                {s.description && <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{s.description}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ---------------- Article view ----------------
async function ArticleView({ article }: { article: NonNullable<Awaited<ReturnType<typeof getArticleBySlug>>> }) {
  // Only published articles are publicly viewable
  if (article.status !== "PUBLISHED") notFound();

  const user = await getCurrentUser();
  const tagIds = article.tags.map((t) => t.tagId);
  const [related, relatedByTag, categories] = await Promise.all([
    getRelatedArticles(article, 4),
    getRelatedByTags(article.id, tagIds, 4),
    getActiveCategories(),
  ]);
  // Dedupe: remove tag-related articles already in the main related list.
  const relatedIds = new Set(related.map((a) => a.id));
  const tagRelated = relatedByTag.filter((a) => !relatedIds.has(a.id));

  // Engagement: increment view count (fire-and-forget, but await so tracker can complement)
  incrementViewCount(article.id);

  const contentHtml = article.contentHtml || renderMarkdown(article.content);
  const toc = extractToc(article.content);
  const takeaways = parseJson<string[]>(article.takeaways, []);
  const faq = parseJson<{ q: string; a: string }[]>(article.faq, []);
  const sources = parseJson<{ title: string; url?: string }[]>(article.sources, []);

  // Is this article liked/bookmarked by current user?
  let liked = false;
  let bookmarked = false;
  if (user) {
    const [l, b] = await Promise.all([
      db.like.findUnique({ where: { userId_articleId: { userId: user.id, articleId: article.id } } }),
      db.bookmark.findUnique({ where: { userId_articleId: { userId: user.id, articleId: article.id } } }),
    ]);
    liked = !!l;
    bookmarked = !!b;
  }

  const url = `${SITE_URL}/${article.category.slug}/${article.slug}`;
  const cat = article.category;
  const parentCat = cat.parentId ? categories.find((c) => c.id === cat.parentId) : null;

  const crumbs = parentCat
    ? [
        { label: parentCat.name, href: `/${parentCat.slug}` },
        { label: cat.name, href: `/${parentCat.slug}/${cat.slug}` },
        { label: article.title },
      ]
    : [{ label: cat.name, href: `/${cat.slug}` }, { label: article.title }];

  // Fetch approved comments with nested children
  const comments = await db.comment.findMany({
    where: { articleId: article.id, status: "APPROVED", parentId: null },
    include: {
      user: { select: { id: true, name: true, image: true } },
      children: {
        include: { user: { select: { id: true, name: true, image: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Fetch the current user's liked comment IDs for this article
  const likedCommentIds = user
    ? await db.commentLike.findMany({
        where: { userId: user.id, comment: { articleId: article.id } },
        select: { commentId: true },
      }).then((likes) => new Set(likes.map((l) => l.commentId)))
    : new Set<string>();

  // Inject isLiked into each comment
  const commentsWithLikes = comments.map((c) => ({
    ...c,
    isLiked: likedCommentIds.has(c.id),
    children: (c.children || []).map((child) => ({
      ...child,
      isLiked: likedCommentIds.has(child.id),
    })),
  }));

  return (
    <article className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
      <ReadingProgress />
      <ArticleEngagementTracker articleId={article.id} />

      <JsonLdArticle article={article} />
      <JsonLdBreadcrumb items={crumbs} />
      {faq.length > 0 && <JsonLdFaq faq={faq} />}

      <BreadcrumbNav items={crumbs} />

      {/* Header */}
      <header className="mt-6 max-w-3xl">
        <div className="flex items-center gap-2 mb-3">
          <Link href={parentCat ? `/${parentCat.slug}/${cat.slug}` : `/${cat.slug}`}>
            <Badge className="bg-primary/10 text-primary hover:bg-primary/20">{cat.name}</Badge>
          </Link>
          {article.isTrending && <Badge variant="destructive">Trending</Badge>}
          {article.isEditorPick && <Badge variant="outline">Editor's pick</Badge>}
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight">
          {article.title}
        </h1>
        {article.excerpt && (
          <p className="mt-4 text-lg sm:text-xl text-muted-foreground leading-relaxed">
            {article.excerpt}
          </p>
        )}

        {/* Byline */}
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={`/author/${article.author.slug}`} className="group flex items-center gap-2.5">
            <Avatar className="h-10 w-10">
              <AvatarImage src={article.author.profileImage || undefined} alt={article.author.displayName} />
              <AvatarFallback className="bg-primary/10 text-primary font-serif font-bold">
                {article.author.displayName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold group-hover:text-primary">{article.author.displayName}</p>
              <p className="text-xs text-muted-foreground">{article.author.expertise || "Contributor"}</p>
            </div>
          </Link>
          <div className="h-8 w-px bg-border hidden sm:block" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {article.publishedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> {formatDateTime(article.publishedAt)}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <RefreshCw className="h-3.5 w-3.5" /> Updated {formatDateTime(article.updatedAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {article.readingTime} min read
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" /> {formatNumber(article.viewCount)} views
            </span>
          </div>
        </div>

        {/* Action bar */}
        <div className="mt-5">
          <ArticleActions
            articleId={article.id}
            initialLiked={liked}
            initialBookmarked={bookmarked}
            likeCount={article.likeCount}
            title={article.title}
            url={url}
          />
        </div>
      </header>

      {/* Hero image */}
      {article.featuredImage ? (
        <figure className="mt-8 overflow-hidden rounded-xl border border-border shadow-lg">
          <div className="relative aspect-[16/9] bg-muted">
            <Image
              src={article.featuredImage}
              alt={article.title}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 1024px"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
          </div>
        </figure>
      ) : (
        <div className="mt-8 h-2 rounded-full bg-gradient-to-r from-primary/40 via-primary/20 to-transparent" aria-hidden />
      )}

      {/* Body + sidebar */}
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        {/* Sidebar (TOC + takeaways) */}
        <aside className="lg:col-span-3 order-2 lg:order-1">
          <div className="lg:sticky lg:top-24 space-y-6">
            {toc.length > 0 && <TableOfContents items={toc} />}
            {takeaways.length > 0 && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  <p className="font-serif text-sm font-bold uppercase tracking-wider text-primary">Key takeaways</p>
                </div>
                <ul className="space-y-2 text-sm">
                  {takeaways.map((t, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-serif font-bold text-primary/50">{i + 1}.</span>
                      <span className="text-foreground/90">{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>

        {/* Article body */}
        <div id="article-body" className="lg:col-span-9 order-1 lg:order-2">
          <div
            className="prose-editorial max-w-none font-sans text-[1.0625rem]"
            dangerouslySetInnerHTML={{ __html: contentHtml }}
          />

          {/* Sources */}
          {sources.length > 0 && (
            <section className="mt-10 rounded-xl border border-border bg-secondary/30 p-5">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="h-4 w-4 text-primary" />
                <h2 className="font-serif text-lg font-bold">Sources & references</h2>
              </div>
              <ol className="space-y-2 text-sm">
                {sources.map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-serif font-bold text-muted-foreground">{i + 1}.</span>
                    <span>
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary hover:underline">
                          {s.title}
                        </a>
                      ) : (
                        <span className="text-foreground/90">{s.title}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* FAQ */}
          {faq.length > 0 && (
            <section className="mt-8">
              <h2 className="font-serif text-2xl font-bold mb-4">Frequently asked questions</h2>
              <div className="space-y-3">
                {faq.map((f, i) => (
                  <details key={i} className="group rounded-lg border border-border bg-card p-4">
                    <summary className="flex cursor-pointer items-center justify-between font-semibold text-foreground list-none">
                      {f.q}
                      <span className="text-primary transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground mr-1">Tagged:</span>
              {article.tags.map(({ tag }) => (
                <Link key={tag.id} href={`/tag/${tag.slug}`}>
                  <Badge variant="outline" className="hover:bg-accent cursor-pointer">#{tag.name}</Badge>
                </Link>
              ))}
            </div>
          )}

          {/* Author card */}
          <section className="mt-10 rounded-xl border border-border bg-card p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar className="h-16 w-16 shrink-0">
                <AvatarImage src={article.author.profileImage || undefined} alt={article.author.displayName} />
                <AvatarFallback className="bg-primary/10 text-primary font-serif text-xl font-bold">
                  {article.author.displayName.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Written by</p>
                <Link href={`/author/${article.author.slug}`} className="group">
                  <h3 className="font-serif text-xl font-bold group-hover:text-primary">{article.author.displayName}</h3>
                </Link>
                {article.author.bio && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{article.author.bio}</p>}
              </div>
              <Link href={`/author/${article.author.slug}`}>
                <button className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-primary hover:text-primary transition-colors">
                  View profile
                </button>
              </Link>
            </div>
          </section>

          {/* Comments */}
          <CommentsSection articleId={article.id} initialComments={commentsWithLikes as any} authorUserId={article.author.userId} />
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-border pt-10">
          <h2 className="font-serif text-2xl font-bold mb-6">Related stories</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}

      {/* More by tag */}
      {tagRelated.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl font-bold mb-6 flex items-center gap-2">
            More on similar topics
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {tagRelated.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}

      {/* Pull quote divider */}
      <div className="mt-16 flex justify-center">
        <Quote className="h-8 w-8 text-primary/30" />
      </div>
    </article>
  );
}
