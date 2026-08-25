import { requireRole } from "@/lib/session";
import { getActiveCategories } from "@/lib/queries";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { CategoriesManager } from "@/components/dashboard/categories-manager";

export const metadata = { title: "Categories", robots: { index: false, follow: false } };

export default async function AdminCategoriesPage() {
  const user = await requireRole("ADMIN");
  const categories = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { articles: true } } },
  });

  return (
    <>
      <PageHeader title="Categories" description={`${categories.length} categories`} />
      <CategoriesManager categories={categories} />
    </>
  );
}
