import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { ArticleListClient } from "@/components/dashboard/article-list-client";

export const metadata = { title: "My Articles", robots: { index: false, follow: false } };

export default async function MyArticlesPage() {
  const user = await requireRole("AUTHOR");
  const author = await db.author.findUnique({ where: { userId: user.id } });
  if (!author) return <p className="text-muted-foreground">Author profile not found.</p>;

  const articles = await db.article.findMany({
    where: { authorId: author.id },
    include: { category: true, tags: { include: { tag: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return <ArticleListClient articles={articles} />;
}
