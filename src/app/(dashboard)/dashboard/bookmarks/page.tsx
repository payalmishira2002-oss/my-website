import Link from "next/link";
import { requireAuth } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { ArticleCard } from "@/components/article/article-card";
import { Bookmark } from "lucide-react";

export const metadata = { title: "Bookmarks", robots: { index: false, follow: false } };

export default async function BookmarksPage() {
  const user = await requireAuth();
  const bookmarks = await db.bookmark.findMany({
    where: { userId: user.id },
    include: { article: { include: { author: true, category: true, tags: { include: { tag: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <PageHeader title="Bookmarks" description={`${bookmarks.length} saved articles`} />
      {bookmarks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">No bookmarks yet.</p>
          <Link href="/" className="mt-3 inline-block text-primary font-medium hover:underline">Browse articles</Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {bookmarks.map((b) => (
            <ArticleCard key={b.id} article={b.article as any} />
          ))}
        </div>
      )}
    </>
  );
}
