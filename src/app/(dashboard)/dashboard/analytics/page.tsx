import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { getAuthorAnalytics } from "@/lib/queries";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AuthorAnalyticsChart } from "@/components/dashboard/author-analytics-chart";
import { formatNumber } from "@/lib/seo";
import { TrendingUp, Eye, Heart, FileText, Award } from "lucide-react";

export const metadata = { title: "Author Analytics", robots: { index: false, follow: false } };

export default async function AuthorAnalyticsPage() {
  const user = await requireRole("AUTHOR");
  const author = await db.author.findUnique({ where: { userId: user.id } });
  if (!author) notFound();

  const stats = await getAuthorAnalytics(author.id);

  return (
    <>
      <PageHeader title="Your Analytics" description="Performance of your published articles." />

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <SummaryCard icon={<FileText className="h-5 w-5" />} value={stats.totalArticles} label="Published articles" tone="bg-primary/10 text-primary" />
        <SummaryCard icon={<Eye className="h-5 w-5" />} value={formatNumber(stats.totalViews)} label="Total views" tone="bg-blue-100 text-blue-700" />
        <SummaryCard icon={<Heart className="h-5 w-5" />} value={formatNumber(stats.totalLikes)} label="Total likes" tone="bg-rose-100 text-rose-700" />
        <SummaryCard icon={<TrendingUp className="h-5 w-5" />} value={formatNumber(stats.avgViews)} label="Avg views / article" tone="bg-emerald-100 text-emerald-700" />
      </div>

      {/* Top articles chart */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <Award className="h-4 w-4 text-primary" /> Your top articles by views
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.topArticles.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <p>You haven&apos;t published any articles yet.</p>
              <Link href="/dashboard/articles/new" className="mt-3 inline-block text-primary font-medium hover:underline">
                Write your first article
              </Link>
            </div>
          ) : (
            <AuthorAnalyticsChart articles={stats.topArticles} />
          )}
        </CardContent>
      </Card>
    </>
  );
}

function SummaryCard({ icon, value, label, tone }: { icon: React.ReactNode; value: string | number; label: string; tone: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <div className={`grid h-10 w-10 place-items-center rounded-full ${tone}`}>{icon}</div>
        <div>
          <p className="font-serif text-2xl font-bold leading-none">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{label}</p>
        </div>
      </div>
    </div>
  );
}
