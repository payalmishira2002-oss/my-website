"use client";

import Link from "next/link";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";

type Article = {
  id: string;
  title: string;
  slug: string;
  views: number;
  likes: number;
  category: { slug: string; name: string };
};

const TOP_COLOR = "oklch(0.45 0.12 160)";

export function AuthorAnalyticsChart({ articles }: { articles: Article[] }) {
  // Truncate titles for the chart labels
  const data = articles.map((a) => ({
    name: a.title.length > 24 ? a.title.slice(0, 24) + "…" : a.title,
    fullName: a.title,
    views: a.views,
    likes: a.likes,
    slug: a.slug,
    categorySlug: a.category.slug,
  }));

  const maxViews = Math.max(...data.map((d) => d.views), 1);

  return (
    <div className="space-y-4">
      {/* Bar chart */}
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <defs>
              <linearGradient id="viewsBarGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="oklch(0.45 0.12 160)" stopOpacity={0.7} />
                <stop offset="100%" stopColor="oklch(0.45 0.12 160)" stopOpacity={1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.91 0.005 90)" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: "oklch(0.5 0.01 90)" }} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "oklch(0.5 0.01 90)" }} tickLine={false} axisLine={false} width={140} />
            <Tooltip
              contentStyle={{
                backgroundColor: "white",
                border: "1px solid oklch(0.91 0.005 90)",
                borderRadius: "0.5rem",
                fontSize: "12px",
              }}
              cursor={{ fill: "oklch(0.96 0.004 90)" }}
              formatter={(value: any, name: any) => [value, name === "views" ? "Views" : "Likes"]}
            />
            <Bar dataKey="views" fill="url(#viewsBarGrad)" radius={[0, 4, 4, 0]} name="Views" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Article list with bars */}
      <div className="space-y-3 pt-4 border-t border-border">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Performance breakdown</p>
        {data.map((a, i) => (
          <Link
            key={a.slug}
            href={`/${a.categorySlug}/${a.slug}`}
            className="group block"
          >
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="font-medium group-hover:text-primary line-clamp-1">
                <span className="text-muted-foreground/50 font-serif mr-2">{i + 1}.</span>
                {a.fullName}
              </span>
              <span className="text-muted-foreground ml-2 shrink-0">{a.views} views</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${(a.views / maxViews) * 100}%`,
                  background: i === 0 ? TOP_COLOR : "oklch(0.6 0.12 160)",
                }}
              />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
