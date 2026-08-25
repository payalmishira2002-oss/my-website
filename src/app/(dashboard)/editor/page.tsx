import Link from "next/link";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { ARTICLE_STATUS_META } from "@/lib/roles";
import { TimeAgo } from "@/components/layout/time-ago";
import { StatCard, PageHeader } from "@/components/dashboard/ui-bits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Eye, CheckCircle2, XCircle, Calendar, Flag, MessageSquare, Send, Inbox } from "lucide-react";

export const metadata = { title: "Editor Desk", robots: { index: false, follow: false } };

export default async function EditorDeskPage() {
  const user = await requireRole("EDITOR");

  const [pending, underReview, approved, scheduled, published, rejected, reports, comments] = await Promise.all([
    db.article.count({ where: { status: "SUBMITTED" } }),
    db.article.count({ where: { status: "UNDER_REVIEW" } }),
    db.article.count({ where: { status: "APPROVED" } }),
    db.article.count({ where: { status: "SCHEDULED" } }),
    db.article.count({ where: { status: "PUBLISHED" } }),
    db.article.count({ where: { status: "REJECTED" } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.comment.count({ where: { status: "PENDING" } }),
  ]);

  const queue = await db.article.findMany({
    where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
    include: { author: true, category: true },
    orderBy: { updatedAt: "asc" },
    take: 20,
  });

  return (
    <>
      <PageHeader title="Editor Desk" description="Review and publish submissions." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Inbox className="h-5 w-5" />} value={pending} label="Pending review" tone="amber" />
        <StatCard icon={<Eye className="h-5 w-5" />} value={underReview} label="Under review" tone="primary" />
        <StatCard icon={<CheckCircle2 className="h-5 w-5" />} value={approved} label="Approved" tone="emerald" />
        <StatCard icon={<Calendar className="h-5 w-5" />} value={scheduled} label="Scheduled" tone="violet" />
        <StatCard icon={<CheckCircle2 className="h-5 w-5" />} value={published} label="Published" tone="emerald" />
        <StatCard icon={<XCircle className="h-5 w-5" />} value={rejected} label="Rejected" tone="rose" />
        <StatCard icon={<Flag className="h-5 w-5" />} value={reports} label="Open reports" tone="rose" />
        <StatCard icon={<MessageSquare className="h-5 w-5" />} value={comments} label="Pending comments" tone="amber" />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="font-serif text-lg">Review queue</CardTitle>
        </CardHeader>
        <CardContent>
          {queue.length === 0 ? (
            <div className="py-12 text-center">
              <Inbox className="mx-auto h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">The queue is empty. Nice work!</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {queue.map((a) => {
                const meta = ARTICLE_STATUS_META[a.status as keyof typeof ARTICLE_STATUS_META];
                return (
                  <div key={a.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <Link href={`/editor/articles/${a.id}`} className="font-medium hover:text-primary line-clamp-1">{a.title}</Link>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>by {a.author.displayName}</span>
                        <span>·</span>
                        <span>{a.category.name}</span>
                        <span>·</span>
                        <span><TimeAgo date={a.updatedAt} /></span>
                      </div>
                    </div>
                    <Badge variant="outline" className={meta?.color}>{meta?.label}</Badge>
                    <Button asChild size="sm"><Link href={`/editor/articles/${a.id}`}>Review</Link></Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
