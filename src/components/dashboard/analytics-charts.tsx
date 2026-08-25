"use client";

import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Eye, Heart, FileText, PieChart as PieIcon } from "lucide-react";
import { formatNumber } from "@/lib/seo";

type TimeSeries = { date: string; articles: number; views: number; likes: number };
type CategoryDatum = { name: string; count: number };
type StatusDatum = { name: string; value: number };
type TopArticle = {
  id: string;
  title: string;
  viewCount: number;
  likeCount: number;
  slug: string;
  category: { slug: string; name: string };
};

const STATUS_COLORS: Record<string, string> = {
  PUBLISHED: "oklch(0.45 0.12 160)",
  DRAFT: "oklch(0.7 0.01 90)",
  SUBMITTED: "oklch(0.75 0.15 70)",
  UNDER_REVIEW: "oklch(0.62 0.18 230)",
  APPROVED: "oklch(0.7 0.15 150)",
  SCHEDULED: "oklch(0.6 0.2 290)",
  REJECTED: "oklch(0.6 0.22 25)",
};

const STATUS_LABELS: Record<string, string> = {
  PUBLISHED: "Published",
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  APPROVED: "Approved",
  SCHEDULED: "Scheduled",
  REJECTED: "Rejected",
};

export function AnalyticsCharts({
  timeseries,
  perCategory,
  statusDist,
  topArticles,
}: {
  timeseries: TimeSeries[];
  perCategory: CategoryDatum[];
  statusDist: StatusDatum[];
  topArticles: TopArticle[];
}) {
  const totalViews = timeseries.reduce((s, d) => s + d.views, 0);
  const totalLikes = timeseries.reduce((s, d) => s + d.likes, 0);
  const totalArticles = timeseries.reduce((s, d) => s + d.articles, 0);
  const avgViews = totalArticles > 0 ? Math.round(totalViews / totalArticles) : 0;

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard icon={<FileText className="h-5 w-5" />} value={totalArticles} label="Articles published (30d)" tone="bg-primary/10 text-primary" />
        <SummaryCard icon={<Eye className="h-5 w-5" />} value={formatNumber(totalViews)} label="Views (30d)" tone="bg-blue-100 text-blue-700" />
        <SummaryCard icon={<Heart className="h-5 w-5" />} value={formatNumber(totalLikes)} label="Likes (30d)" tone="bg-rose-100 text-rose-700" />
        <SummaryCard icon={<TrendingUp className="h-5 w-5" />} value={formatNumber(avgViews)} label="Avg views / article" tone="bg-emerald-100 text-emerald-700" />
      </div>

      {/* Time-series area chart */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" /> Publishing activity (last 30 days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeseries} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(0.45 0.12 160)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="oklch(0.45 0.12 160)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="articlesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(0.75 0.15 70)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="oklch(0.75 0.15 70)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.91 0.005 90)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "oklch(0.5 0.01 90)" }} tickLine={false} axisLine={false} interval={3} />
                <YAxis tick={{ fontSize: 11, fill: "oklch(0.5 0.01 90)" }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid oklch(0.91 0.005 90)",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                  }}
                />
                <Area type="monotone" dataKey="views" stroke="oklch(0.45 0.12 160)" strokeWidth={2} fill="url(#viewsGrad)" name="Views" />
                <Area type="monotone" dataKey="articles" stroke="oklch(0.75 0.15 70)" strokeWidth={2} fill="url(#articlesGrad)" name="Articles" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Articles per category bar chart */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" /> Articles by category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perCategory} layout="vertical" margin={{ top: 5, right: 10, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.91 0.005 90)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "oklch(0.5 0.01 90)" }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "oklch(0.5 0.01 90)" }} tickLine={false} axisLine={false} width={80} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid oklch(0.91 0.005 90)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                    cursor={{ fill: "oklch(0.96 0.004 90)" }}
                  />
                  <Bar dataKey="count" fill="oklch(0.45 0.12 160)" radius={[0, 4, 4, 0]} name="Articles" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status distribution pie chart */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <PieIcon className="h-4 w-4 text-primary" /> Article status distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDist}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={45}
                    paddingAngle={2}
                  >
                    {statusDist.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || "oklch(0.5 0 0)"} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid oklch(0.91 0.005 90)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                    formatter={(value: any, name: any) => [value, STATUS_LABELS[name as string] || name]}
                  />
                  <Legend
                    formatter={(value) => STATUS_LABELS[value as string] || value}
                    wrapperStyle={{ fontSize: "11px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top articles table */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" /> Top articles by views
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto scrollbar-editorial">
            <table className="w-full text-sm">
              <thead className="text-left border-b border-border">
                <tr>
                  <th className="px-3 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">Title</th>
                  <th className="px-3 py-2 font-semibold hidden sm:table-cell">Category</th>
                  <th className="px-3 py-2 font-semibold text-right">Views</th>
                  <th className="px-3 py-2 font-semibold text-right hidden sm:table-cell">Likes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {topArticles.map((a, i) => (
                  <tr key={a.id} className="hover:bg-secondary/30">
                    <td className="px-3 py-2 font-serif font-bold text-muted-foreground/50">{i + 1}</td>
                    <td className="px-3 py-2">
                      <Link href={`/${a.category.slug}/${a.slug}`} className="font-medium hover:text-primary line-clamp-1">
                        {a.title}
                      </Link>
                    </td>
                    <td className="px-3 py-2 hidden sm:table-cell text-muted-foreground">{a.category.name}</td>
                    <td className="px-3 py-2 text-right font-medium">{formatNumber(a.viewCount)}</td>
                    <td className="px-3 py-2 text-right hidden sm:table-cell text-muted-foreground">{a.likeCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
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
