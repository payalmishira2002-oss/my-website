import Link from "next/link";
import { requireAuth } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { ArticleCard } from "@/components/article/article-card";
import { Users } from "lucide-react";

export const metadata = { title: "Following", robots: { index: false, follow: false } };

export default async function FollowingPage() {
  const user = await requireAuth();

  // Authors the user follows, with their latest articles
  const follows = await db.follow.findMany({
    where: { followerId: user.id },
    include: {
      author: {
        include: {
          articles: {
            where: { status: "PUBLISHED" },
            include: { author: true, category: true, tags: { include: { tag: true } } },
            orderBy: { publishedAt: "desc" },
            take: 3,
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Flatten to a feed of recent articles from followed authors
  const feed = follows
    .flatMap((f) => f.author.articles)
    .sort((a, b) => (b.publishedAt?.getTime() || 0) - (a.publishedAt?.getTime() || 0))
    .slice(0, 9);

  return (
    <>
      <PageHeader
        title="Following"
        description={follows.length === 0 ? "You're not following any authors yet." : `${follows.length} author${follows.length === 1 ? "" : "s"} you follow`}
      />

      {follows.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground mb-2">Discover authors whose work you want to keep up with.</p>
            <Link href="/" className="text-primary font-medium hover:underline">Browse articles</Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Authors you follow */}
          <section className="mb-10">
            <h2 className="font-serif text-lg font-bold mb-4">Authors you follow</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {follows.map((f) => (
                <Link
                  key={f.id}
                  href={`/author/${f.author.slug}`}
                  className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 lift"
                >
                  <Avatar className="h-12 w-12 shrink-0">
                    <AvatarImage src={f.author.profileImage || undefined} alt={f.author.displayName} />
                    <AvatarFallback className="bg-primary/10 text-primary font-serif font-bold">
                      {f.author.displayName.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h3 className="font-serif font-bold group-hover:text-primary truncate">{f.author.displayName}</h3>
                    {f.author.bio && <p className="text-xs text-muted-foreground line-clamp-1">{f.author.bio}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent articles from followed authors */}
          {feed.length > 0 && (
            <section>
              <h2 className="font-serif text-lg font-bold mb-4">Latest from authors you follow</h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {feed.map((a) => (
                  <ArticleCard key={a.id} article={a as any} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
