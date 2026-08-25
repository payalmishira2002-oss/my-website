import Link from "next/link";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { StatCard, PageHeader } from "@/components/dashboard/ui-bits";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, FileText, CheckCircle2, Clock, MessageSquare, FolderTree, Flag, Send, TrendingUp, ShieldCheck } from "lucide-react";
import { formatNumber } from "@/lib/seo";
import { TimeAgo } from "@/components/layout/time-ago";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const user = await requireRole("ADMIN");

  const [users, authors, articles, published, drafts, pending, comments, categories, reports, recentSignups, perCategory, topAuthors] = await Promise.all([
    db.user.count(),
    db.author.count(),
    db.article.count(),
    db.article.count({ where: { status: "PUBLISHED" } }),
    db.article.count({ where: { status: "DRAFT" } }),
    db.article.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    db.comment.count(),
    db.category.count(),
    db.report.count({ where: { status: "OPEN" } }),
    db.user.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, email: true, role: true, createdAt: true } }),
    db.article.groupBy({ by: ["categoryId"], where: { status: "PUBLISHED" }, _count: true, orderBy: { _count: { categoryId: "desc" } }, take: 6 }),
    db.author.findMany({ include: { articles: { where: { status: "PUBLISHED" }, select: { viewCount: true } } }, take: 5 }),
  ]);

  const categoryNames = await Promise.all(
    perCategory.map(async (g) => {
      const c = await db.category.findUnique({ where: { id: g.categoryId } });
      return { name: c?.name || "Unknown", count: g._count };
    })
  );

  const topAuthorsRanked = topAuthors
    .map((a) => ({ id: a.id, displayName: a.displayName, slug: a.slug, views: a.articles.reduce((s, x) => s + x.viewCount, 0), count: a.articles.length }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const maxCat = Math.max(...categoryNames.map((c) => c.count), 1);

  return (
    <>
      <PageHeader title="Admin Panel" description="Platform overview and management." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Users className="h-5 w-5" />} value={users} label="Users" tone="primary" />
        <StatCard icon={<FileText className="h-5 w-5" />} value={articles} label="Articles" />
        <StatCard icon={<CheckCircle2 className="h-5 w-5" />} value={published} label="Published" tone="emerald" />
        <StatCard icon={<Clock className="h-5 w-5" />} value={pending} label="Pending review" tone="amber" />
        <StatCard icon={<Clock className="h-5 w-5" />} value={drafts} label="Drafts" />
        <StatCard icon={<MessageSquare className="h-5 w-5" />} value={comments} label="Comments" />
        <StatCard icon={<FolderTree className="h-5 w-5" />} value={categories} label="Categories" />
        <StatCard icon={<Flag className="h-5 w-5" />} value={reports} label="Open reports" tone="rose" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Articles per category */}
        <Card>
          <CardHeader><CardTitle className="font-serif text-lg flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> Articles per category</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {categoryNames.map((c) => (
              <div key={c.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-muted-foreground">{c.count}</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${(c.count / maxCat) * 100}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Top authors */}
        <Card>
          <CardHeader><CardTitle className="font-serif text-lg">Top authors</CardTitle></CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {topAuthorsRanked.map((a, i) => (
                <div key={a.id} className="flex items-center gap-3 py-2.5">
                  <span className="font-serif text-lg font-bold text-muted-foreground/50 w-6">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/author/${a.slug}`} className="font-medium hover:text-primary truncate block">{a.displayName}</Link>
                    <p className="text-xs text-muted-foreground">{a.count} articles · {formatNumber(a.views)} reads</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent signups */}
      <Card className="mt-6">
        <CardHeader><CardTitle className="font-serif text-lg">Recent signups</CardTitle></CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {recentSignups.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2.5">
                <div className="min-w-0">
                  <p className="font-medium truncate">{u.name || u.email}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground"><TimeAgo date={u.createdAt} /></span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">{u.role}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick actions */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Button asChild variant="outline" className="h-auto flex-col items-start gap-1 p-4"><Link href="/admin/users"><Users className="h-5 w-5" /> Manage users</Link></Button>
        <Button asChild variant="outline" className="h-auto flex-col items-start gap-1 p-4"><Link href="/admin/categories"><FolderTree className="h-5 w-5" /> Manage categories</Link></Button>
        <Button asChild variant="outline" className="h-auto flex-col items-start gap-1 p-4"><Link href="/admin/articles"><FileText className="h-5 w-5" /> Manage articles</Link></Button>
        <Button asChild variant="outline" className="h-auto flex-col items-start gap-1 p-4"><Link href="/admin/settings"><ShieldCheck className="h-5 w-5" /> Site settings</Link></Button>
      </div>
    </>
  );
}
