import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { ReportsManager } from "@/components/dashboard/reports-manager";

export const metadata = { title: "Reports", robots: { index: false, follow: false } };

export default async function AdminReportsPage() {
  const user = await requireRole("EDITOR");
  const reports = await db.report.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      article: { select: { id: true, title: true, slug: true, category: { select: { slug: true } } } },
      reporter: { select: { name: true, email: true } },
      handler: { select: { name: true } },
    },
  });

  return (
    <>
      <PageHeader title="Reports" description={`${reports.length} total reports`} />
      <ReportsManager reports={reports} />
    </>
  );
}
