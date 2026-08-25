import { notFound } from "next/navigation";
import { requireRole } from "@/lib/session";
import { getActiveCategories } from "@/lib/queries";
import { db } from "@/lib/db";
import { ArticleEditor } from "@/components/dashboard/article-editor";

export const metadata = { title: "Edit article", robots: { index: false, follow: false } };

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("AUTHOR");
  const author = await db.author.findUnique({ where: { userId: user.id } });
  if (!author) notFound();

  const article = await db.article.findFirst({
    where: { id, authorId: author.id },
    include: { tags: { include: { tag: true } } },
  });
  if (!article) notFound();

  const [categories, tags] = await Promise.all([
    getActiveCategories(),
    db.tag.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <ArticleEditor
      categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, parentId: c.parentId }))}
      existingTags={tags}
      initial={article as any}
      mode="edit"
    />
  );
}
