import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { formatDateTime } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Audit Log", robots: { index: false, follow: false } };

export default async function AdminAuditPage() {
  const user = await requireRole("ADMIN");
  const logs = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { name: true, email: true } } },
  });

  return (
    <>
      <PageHeader title="Audit Log" description="Recent admin and editorial actions." />
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="overflow-x-auto scrollbar-editorial">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-left">
              <tr>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold hidden md:table-cell">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">No audit entries yet.</td></tr>
              ) : logs.map((l) => (
                <tr key={l.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                  <td className="px-4 py-3">{l.user?.name || l.user?.email || "—"}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="font-mono text-xs">{l.action}</Badge></td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                    {l.targetType && <span>{l.targetType}: </span>}
                    {l.targetId && <span className="font-mono text-xs">{l.targetId.slice(0, 8)}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
