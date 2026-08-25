import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/seo";
import { format, subDays } from "date-fns";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { AnalyticsCharts } from "@/components/dashboard/analytics-charts";

export const metadata = { title: "Analytics", robots: { index: false, follow: false } };

export default async function AdminAnalyticsPage() {
  const user = await requireRole("ADMIN");

  // Last 30 days of published articles for the time-series
  const thirtyDaysAgo = subDays(new Date(), 30);
  const recentArticles = await db.article.findMany({
    where: { status: "PUBLISHED", publishedAt: { gte: thirtyDaysAgo } },
    select: { publishedAt: true, viewCount: true, likeCount: true },
    orderBy: { publishedAt: "asc" },
  });

  // Group by day
  const dayMap = new Map<string, { date: string; articles: number; views: number; likes: number }>();
  for (let i = 29; i >= 0; i--) {
    const d = subDays(new Date(), i);
    const key = format(d, "MMM dd");
    dayMap.set(key, { date: key, articles: 0, views: 0, likes: 0 });
  }
  recentArticles.forEach((a) => {
    if (!a.publishedAt) return;
    const key = format(a.publishedAt, "MMM dd");
    const entry = dayMap.get(key);
    if (entry) {
      entry.articles += 1;
      entry.views += a.viewCount;
      entry.likes += a.likeCount;
    }
  });
  const timeseries = Array.from(dayMap.values());

  // Articles per category
  const perCategoryRaw = await db.article.groupBy({
    by: ["categoryId"],
    where: { status: "PUBLISHED" },
    _count: true,
  });
  const categories = await db.category.findMany();
  const perCategory = await Promise.all(
    perCategoryRaw.map(async (g) => {
      const c = categories.find((x) => x.id === g.categoryId);
      return { name: c?.name || "Unknown", count: g._count };
    })
  );
  perCategory.sort((a, b) => b.count - a.count);

  // Status distribution
  const statusRaw = await db.article.groupBy({ by: ["status"], _count: true });
  const statusDist = statusRaw.map((s) => ({ name: s.status, value: s._count }));

  // Top articles by views
  const topArticles = await db.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { viewCount: "desc" },
    take: 10,
    select: { id: true, title: true, viewCount: true, likeCount: true, slug: true, category: { select: { slug: true, name: true } } },
  });

  return (
    <>
      <PageHeader title="Analytics" description="Platform performance over the last 30 days." />
      <AnalyticsCharts
        timeseries={timeseries}
        perCategory={perCategory}
        statusDist={statusDist}
        topArticles={topArticles as any}
      />
    </>
  );
}
