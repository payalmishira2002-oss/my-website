import { requireRole } from "@/lib/session";
import { getActiveCategories } from "@/lib/queries";
import { db } from "@/lib/db";
import { ArticleEditor } from "@/components/dashboard/article-editor";

export const metadata = { title: "New article", robots: { index: false, follow: false } };

export default async function NewArticlePage() {
  const user = await requireRole("AUTHOR");
  const [categories, tags] = await Promise.all([
    getActiveCategories(),
    db.tag.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <ArticleEditor
      categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, parentId: c.parentId }))}
      existingTags={tags}
      mode="new"
    />
  );
}
