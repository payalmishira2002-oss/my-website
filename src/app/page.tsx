import Link from "next/link";
import { ArrowRight, Sparkles, TrendingUp, Mail, Hash, Star, BookOpen } from "lucide-react";
import {
  getFeaturedArticles,
  getLatestArticles,
  getTrendingArticles,
  getMostRead,
  getEditorPicks,
  getPopularAuthors,
  getActiveCategories,
  getPublishedArticles,
  getTrendingTags,
  getFeaturedContributors,
  getContinueReading,
} from "@/lib/queries";
import { ArticleCard } from "@/components/article/article-card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { JsonLdWebsite } from "@/components/seo";
import { formatNumber } from "@/lib/seo";
import { NewsletterForm } from "@/components/article/newsletter-form";
import { getSiteSettings } from "@/lib/seo";
import { getCurrentUser } from "@/lib/session";

export default async function HomePage() {
  const [featured, latest, trending, mostRead, editorPicks, popularAuthors, categories, settings, trendingTags, featuredContributors] = await Promise.all([
    getFeaturedArticles(5),
    getLatestArticles(9),
    getTrendingArticles(6),
    getMostRead(5),
    getEditorPicks(4),
    getPopularAuthors(5),
    getActiveCategories(),
    getSiteSettings(),
    getTrendingTags(15),
    getFeaturedContributors(4),
  ]);

  // Continue reading: only for logged-in users with reading history
  const currentUser = await getCurrentUser();
  const continueReading = currentUser ? await getContinueReading(currentUser.id, 4) : [];

  const hero = featured[0];
  const heroSide = featured.slice(1, 4);
  const topCategories = categories.filter((c) => !c.parentId).slice(0, 6);

  return (
    <>
      <JsonLdWebsite />

      {/* HERO */}
      <section className="border-b border-border bg-gradient-to-b from-secondary/40 to-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main hero article */}
            {hero && (
              <div className="lg:col-span-2">
                <ArticleCard article={hero} variant="featured" />
              </div>
            )}
            {/* Side stack */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-4 w-4" /> Editor's picks
              </div>
              {heroSide.map((a) => (
                <ArticleCard key={a.id} article={a} variant="compact" />
              ))}
              {editorPicks[0] && (
                <Link href={`/${editorPicks[0].category.slug}/${editorPicks[0].slug}`} className="group mt-2 block rounded-lg border border-border bg-card p-4 lift">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">Must read</p>
                  <h3 className="mt-1 font-serif text-base font-bold leading-snug group-hover:text-primary line-clamp-2">
                    {editorPicks[0].title}
                  </h3>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* MAIN GRID */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        {/* Continue reading (logged-in users with history) */}
        {continueReading.length > 0 && (
          <section className="mb-12 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-accent/30 to-transparent p-6 sm:p-8">
            <div className="flex items-end justify-between border-b border-border pb-3 mb-6">
              <div>
                <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" /> Continue reading
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">More from the sectors you&apos;ve been reading.</p>
              </div>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {continueReading.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          </section>
        )}

        <div className="grid gap-10 lg:grid-cols-3">
          {/* Latest articles - main column */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-6">
              <h2 className="font-serif text-2xl font-bold">Latest stories</h2>
              <Button asChild variant="ghost" size="sm" className="text-primary">
                <Link href="/search">View all <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {latest.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-8">
            {/* Trending */}
            <div>
              <div className="flex items-center gap-2 border-b border-border pb-3 mb-4">
                <TrendingUp className="h-5 w-5 text-primary" />
                <h3 className="font-serif text-lg font-bold">Trending now</h3>
              </div>
              <ol className="space-y-4">
                {trending.slice(0, 5).map((a, i) => (
                  <li key={a.id} className="flex gap-3">
                    <span className="font-serif text-2xl font-bold text-primary/40 leading-none">{i + 1}</span>
                    <div className="min-w-0">
                      <Link href={`/${a.category.slug}/${a.slug}`} className="group">
                        <h4 className="text-sm font-semibold leading-snug group-hover:text-primary line-clamp-2">{a.title}</h4>
                        <p className="mt-1 text-xs text-muted-foreground">{a.author.displayName} · {a.readingTime}m read</p>
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Most read */}
            <div className="rounded-xl border border-border bg-secondary/30 p-5">
              <h3 className="font-serif text-lg font-bold mb-4">Most read this week</h3>
              <div className="space-y-4">
                {mostRead.slice(0, 4).map((a) => (
                  <ArticleCard key={a.id} article={a} variant="compact" />
                ))}
              </div>
            </div>

            {/* Trending tags */}
            {trendingTags.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Hash className="h-4 w-4 text-primary" />
                  <h3 className="font-serif text-lg font-bold">Trending topics</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {trendingTags.map((tag) => {
                    // Vary size by count for a cloud effect
                    const sizeClass = tag.count >= 4 ? "text-base font-semibold" : tag.count >= 2 ? "text-sm font-medium" : "text-xs";
                    return (
                      <Link
                        key={tag.id}
                        href={`/tag/${tag.slug}`}
                        className={`inline-flex items-center gap-1 rounded-full border border-border bg-secondary/50 px-3 py-1 ${sizeClass} text-muted-foreground hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors`}
                      >
                        <span>#{tag.name}</span>
                        <span className="text-[10px] text-muted-foreground/60">{tag.count}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Newsletter */}
            <div className="rounded-xl bg-primary p-5 text-primary-foreground">
              <Mail className="h-6 w-6 mb-2" />
              <h3 className="font-serif text-lg font-bold">The weekly brief</h3>
              <p className="mt-1 text-sm text-primary-foreground/80">
                One email. The stories that mattered, in context. No noise.
              </p>
              <NewsletterForm />
            </div>
          </aside>
        </div>

        {/* Category sections */}
        <div className="mt-16 space-y-12">
          {topCategories.slice(0, 4).map(async (cat) => {
            const catArticles = await getPublishedArticles({ categoryId: cat.id, take: 4, orderBy: "newest" });
            if (catArticles.length === 0) return null;
            return (
              <section key={cat.id}>
                <div className="flex items-end justify-between border-b border-border pb-3 mb-6">
                  <div>
                    <h2 className="font-serif text-2xl font-bold">{cat.name}</h2>
                    {cat.description && <p className="mt-1 text-sm text-muted-foreground line-clamp-1">{cat.description}</p>}
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/${cat.slug}`}>More in {cat.name} <ArrowRight className="ml-1 h-4 w-4" /></Link>
                  </Button>
                </div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {catArticles.map((a) => (
                    <ArticleCard key={a.id} article={a} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Popular authors */}
        {popularAuthors.length > 0 && (
          <section className="mt-16">
            <div className="flex items-end justify-between border-b border-border pb-3 mb-6">
              <h2 className="font-serif text-2xl font-bold">Voices to follow</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {popularAuthors.map((author) => (
                <Link key={author.id} href={`/author/${author.slug}`} className="group rounded-xl border border-border bg-card p-5 lift">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={author.profileImage || undefined} alt={author.displayName} />
                      <AvatarFallback className="bg-primary/10 text-primary font-serif font-bold">
                        {author.displayName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <h3 className="font-serif font-bold truncate group-hover:text-primary">{author.displayName}</h3>
                      <p className="text-xs text-muted-foreground">{author.articleCount} articles · {formatNumber(author.totalViews)} reads</p>
                    </div>
                  </div>
                  {author.bio && <p className="mt-3 text-sm text-muted-foreground line-clamp-2">{author.bio}</p>}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured contributors */}
        {featuredContributors.length > 0 && (
          <section className="mt-16">
            <div className="flex items-end justify-between border-b border-border pb-3 mb-6">
              <div>
                <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
                  <Star className="h-5 w-5 text-primary" /> Featured contributors
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">Most-followed voices on The Editorial.</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredContributors.map((author, i) => (
                <Link
                  key={author.id}
                  href={`/author/${author.slug}`}
                  className="group relative overflow-hidden rounded-xl border border-border bg-card p-5 lift"
                >
                  {i === 0 && author.followerCount > 0 && (
                    <span className="absolute right-3 top-3 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                      Top voice
                    </span>
                  )}
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={author.profileImage || undefined} alt={author.displayName} />
                    <AvatarFallback className="bg-primary/10 text-primary font-serif text-xl font-bold">
                      {author.displayName.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="mt-3 font-serif text-lg font-bold group-hover:text-primary">{author.displayName}</h3>
                  {author.bio && <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{author.bio}</p>}
                  <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{author.followerCount} followers</span>
                    <span>·</span>
                    <span>{author.articleCount} articles</span>
                    <span>·</span>
                    <span>{formatNumber(author.totalViews)} reads</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Explore sectors */}
        <section className="mt-16">
          <div className="flex items-end justify-between border-b border-border pb-3 mb-6">
            <h2 className="font-serif text-2xl font-bold">Explore sectors</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {topCategories.map((cat) => (
              <Link key={cat.id} href={`/${cat.slug}`} className="group rounded-lg border border-border bg-card p-4 lift">
                <h3 className="font-serif font-bold group-hover:text-primary">{cat.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{cat.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
