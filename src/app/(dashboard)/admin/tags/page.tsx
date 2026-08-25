import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { TagsManager } from "@/components/dashboard/tags-manager";

export const metadata = { title: "Tags", robots: { index: false, follow: false } };

export default async function AdminTagsPage() {
  const user = await requireRole("ADMIN");
  const tags = await db.tag.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { articles: true } } },
  });

  return (
    <>
      <PageHeader title="Tags" description={`${tags.length} tags`} />
      <TagsManager tags={tags} />
    </>
  );
}
