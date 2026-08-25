import Link from "next/link";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { AdminArticlesClient } from "@/components/dashboard/admin-articles-client";

export const metadata = { title: "Articles", robots: { index: false, follow: false } };

export default async function AdminArticlesPage() {
  const user = await requireRole("ADMIN");
  const [articles, categories, authors] = await Promise.all([
    db.article.findMany({
      include: { author: true, category: true },
      orderBy: { updatedAt: "desc" },
    }),
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.author.findMany({ orderBy: { displayName: "asc" } }),
  ]);

  return (
    <>
      <PageHeader title="Articles" description={`${articles.length} total`} />
      <AdminArticlesClient articles={articles} categories={categories} authors={authors} />
    </>
  );
}
