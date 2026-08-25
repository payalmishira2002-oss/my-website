import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/session";
import { getAuthorForUser, getDashboardStats, getArticlesByAuthor, getActiveCategories } from "@/lib/queries";
import { ARTICLE_STATUS_META } from "@/lib/roles";
import { formatDateTime, formatNumber } from "@/lib/seo";
import { TimeAgo } from "@/components/layout/time-ago";
import { StatCard, PageHeader } from "@/components/dashboard/ui-bits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Eye, Heart, Clock, CheckCircle2, XCircle, Send, Bookmark, PenLine, Sparkles } from "lucide-react";

export const metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default async function DashboardHome() {
  const user = await requireAuth();
  const author = await getAuthorForUser(user.id);
  const [categories, bookmarks] = await Promise.all([
    getActiveCategories(),
    user ? import("@/lib/db").then(({ db }) => db.bookmark.findMany({ where: { userId: user.id }, include: { article: { include: { author: true, category: true } } }, orderBy: { createdAt: "desc" }, take: 5 })) : Promise.resolve([]),
  ]);

  const isAuthor = !!author;
  const stats = isAuthor ? await getDashboardStats("AUTHOR", user.id, author!.id) : null;
  const articles = isAuthor ? await getArticlesByAuthor(author!.id, { take: 6 }) : [];

  return (
    <>
      <PageHeader title={`Welcome, ${user.name?.split(" ")[0] || user.email}`} description={isAuthor ? "Here's what's happening with your articles." : "Your reading activity and account."}>
        {isAuthor && (
          <Button asChild>
            <Link href="/dashboard/articles/new"><PenLine className="mr-2 h-4 w-4" /> Write article</Link>
          </Button>
        )}
      </PageHeader>

      {/* Become contributor CTA for plain users */}
      {!isAuthor && (
        <Card className="mb-6 border-primary/30 bg-gradient-to-br from-primary/5 to-accent/40">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-bold">Become a contributor</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Want to write for The Editorial? Editors review contributor applications. Read our <Link href="/write-for-us" className="text-primary hover:underline">guidelines</Link> to get started.
                </p>
              </div>
            </div>
            <Button asChild variant="outline"><Link href="/write-for-us">Learn more</Link></Button>
          </CardContent>
        </Card>
      )}

      {/* Author stats */}
      {isAuthor && stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<FileText className="h-5 w-5" />} value={(stats as any).total ?? 0} label="Total articles" tone="primary" />
          <StatCard icon={<CheckCircle2 className="h-5 w-5" />} value={(stats as any).published ?? 0} label="Published" tone="emerald" />
          <StatCard icon={<Clock className="h-5 w-5" />} value={(stats as any).drafts ?? 0} label="Drafts" tone="amber" />
          <StatCard icon={<Send className="h-5 w-5" />} value={(stats as any).submitted ?? 0} label="In review" tone="violet" />
          <StatCard icon={<Eye className="h-5 w-5" />} value={formatNumber((stats as any).views ?? 0)} label="Total reads" />
          <StatCard icon={<Heart className="h-5 w-5" />} value={formatNumber((stats as any).likes ?? 0)} label="Total likes" tone="rose" />
          <StatCard icon={<XCircle className="h-5 w-5" />} value={(stats as any).rejected ?? 0} label="Rejected" tone="rose" />
          <StatCard icon={<Bookmark className="h-5 w-5" />} value={bookmarks.length} label="Bookmarks" />
        </div>
      )}

      {/* Recent articles */}
      {isAuthor && (
        <Card className="mt-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-serif text-lg">Recent articles</CardTitle>
            <Button asChild variant="ghost" size="sm"><Link href="/dashboard/articles">View all</Link></Button>
          </CardHeader>
          <CardContent>
            {articles.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground mb-3">You haven't written any articles yet.</p>
                <Button asChild size="sm"><Link href="/dashboard/articles/new"><PenLine className="mr-2 h-4 w-4" /> Write your first article</Link></Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {articles.map((a) => {
                  const meta = ARTICLE_STATUS_META[a.status as keyof typeof ARTICLE_STATUS_META];
                  return (
                    <div key={a.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <Link href={`/dashboard/articles/${a.id}/edit`} className="font-medium hover:text-primary line-clamp-1">{a.title}</Link>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{a.category.name}</span>
                          <span>·</span>
                          <span>Updated <TimeAgo date={a.updatedAt} /></span>
                          {a.status === "PUBLISHED" && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {formatNumber(a.viewCount)}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <Badge variant="outline" className={meta?.color}>{meta?.label || a.status}</Badge>
                      <Button asChild variant="ghost" size="sm"><Link href={`/dashboard/articles/${a.id}/edit`}>Edit</Link></Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Bookmarks */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="font-serif text-lg flex items-center gap-2"><Bookmark className="h-4 w-4 text-primary" /> Recent bookmarks</CardTitle>
        </CardHeader>
        <CardContent>
          {bookmarks.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">No bookmarks yet. Save articles to read later.</p>
          ) : (
            <div className="divide-y divide-border">
              {bookmarks.map((b) => (
                <div key={b.id} className="py-3">
                  <Link href={`/${b.article.category.slug}/${b.article.slug}`} className="font-medium hover:text-primary line-clamp-1">{b.article.title}</Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">by {b.article.author.displayName} · saved <TimeAgo date={b.createdAt} /></p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
