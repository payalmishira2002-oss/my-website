import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { CommentsModeration } from "@/components/dashboard/comments-moderation";

export const metadata = { title: "Comments", robots: { index: false, follow: false } };

export default async function AdminCommentsPage() {
  const user = await requireRole("EDITOR");
  const comments = await db.comment.findMany({
    where: { status: "PENDING" },
    include: {
      user: { select: { id: true, name: true, email: true, image: true } },
      article: { select: { id: true, title: true, slug: true, category: { select: { slug: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const counts = await db.comment.groupBy({ by: ["status"], _count: true });
  const countMap: Record<string, number> = {};
  counts.forEach((c) => (countMap[c.status] = c._count));

  return (
    <>
      <PageHeader title="Comments" description="Moderate reader comments." />
      <CommentsModeration initialComments={comments as any} initialCounts={countMap} />
    </>
  );
}
