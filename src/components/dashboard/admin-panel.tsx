"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserCog,
  FileText,
  Globe2,
  PenSquare,
  Inbox,
  MessageSquare,
  FolderTree,
  Flag,
  ArrowRight,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { ARTICLE_STATUS_META } from "@/lib/roles";
import { formatDateTime, formatNumber, formatRelative } from "@/lib/seo";

type StatsData = {
  users: number;
  authors: number;
  articles: number;
  published: number;
  drafts: number;
  pending: number;
  comments: number;
  categories: number;
  reports: number;
  articlesPerCategory: {
    id: string;
    name: string;
    slug: string;
    _count: { articles: number };
  }[];
  recentSignups: {
    id: string;
    name: string | null;
    email: string;
    username: string | null;
    role: string;
    createdAt: string;
  }[];
  articlesPerStatus: { status: string; count: number }[];
  topAuthors: {
    id: string;
    displayName: string;
    slug: string;
    articleCount: number;
    totalViews: number;
  }[];
};

export function AdminPanel({ initialStats }: { initialStats: StatsData }) {
  const [stats, setStats] = useState<StatsData>(initialStats);

  // Refresh stats on mount (cheap cache-bust)
  useEffect(() => {
    fetch("/api/admin/stats", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.data) setStats(d.data);
      })
      .catch(() => {});
  }, []);

  const maxCatCount = Math.max(
    1,
    ...stats.articlesPerCategory.map((c) => c._count.articles)
  );

  return (
    <div className="space-y-6">
      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Users" value={stats.users} icon={Users} tone="slate" />
        <StatCard label="Authors" value={stats.authors} icon={UserCog} tone="violet" />
        <StatCard label="Articles" value={stats.articles} icon={FileText} tone="emerald" />
        <StatCard label="Published" value={stats.published} icon={Globe2} tone="emerald" />
        <StatCard label="Drafts" value={stats.drafts} icon={PenSquare} tone="amber" />
        <StatCard label="Pending review" value={stats.pending} icon={Inbox} tone="amber" />
        <StatCard label="Comments" value={stats.comments} icon={MessageSquare} tone="cyan" />
        <StatCard label="Categories" value={stats.categories} icon={FolderTree} tone="slate" />
        <StatCard label="Open reports" value={stats.reports} icon={Flag} tone="rose" />
      </div>

      {/* Articles per status */}
      <Card className="p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold">Articles by status</h2>
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {stats.articlesPerStatus.map((s) => {
            const meta =
              ARTICLE_STATUS_META[s.status as keyof typeof ARTICLE_STATUS_META];
            return (
              <div
                key={s.status}
                className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium ${
                  meta ? meta.color : "border-border bg-muted text-foreground"
                }`}
              >
                <span>{meta?.label ?? s.status}</span>
                <span className="font-bold">{s.count}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Articles per category */}
        <Card className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold">Articles by category</h2>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/categories">Manage</Link>
            </Button>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {stats.articlesPerCategory.slice(0, 8).map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <div className="w-32 shrink-0 truncate text-sm font-medium">
                  {c.name}
                </div>
                <div className="relative h-6 flex-1 overflow-hidden rounded bg-muted">
                  <div
                    className="h-full rounded bg-primary/80"
                    style={{
                      width: `${(c._count.articles / maxCatCount) * 100}%`,
                    }}
                  />
                </div>
                <div className="w-10 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
                  {c._count.articles}
                </div>
              </div>
            ))}
            {stats.articlesPerCategory.length === 0 && (
              <p className="text-sm text-muted-foreground">No categories yet.</p>
            )}
          </div>
        </Card>

        {/* Top authors */}
        <Card className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold">Top authors</h2>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </div>
          <ul className="mt-3 flex flex-col gap-3">
            {stats.topAuthors.map((a, idx) => (
              <li key={a.id} className="flex items-center gap-3">
                <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {idx + 1}
                </div>
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarFallback className="bg-muted text-xs font-semibold">
                    {a.displayName[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <Link
                  href={`/author/${a.slug}`}
                  className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary"
                >
                  {a.displayName}
                </Link>
                <div className="text-xs text-muted-foreground">
                  {a.articleCount} articles
                </div>
                <div className="text-sm font-semibold tabular-nums">
                  {formatNumber(a.totalViews)}
                </div>
              </li>
            ))}
            {stats.topAuthors.length === 0 && (
              <li className="text-sm text-muted-foreground">No authors yet.</li>
            )}
          </ul>
        </Card>
      </div>

      {/* Recent signups */}
      <Card className="p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold">Recent signups</h2>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/users">All users</Link>
          </Button>
        </div>
        <ul className="mt-3 divide-y divide-border">
          {stats.recentSignups.map((u) => (
            <li
              key={u.id}
              className="flex flex-wrap items-center gap-3 py-2 text-sm"
            >
              <Avatar className="h-8 w-8 border border-border">
                <AvatarFallback className="bg-muted text-xs font-semibold">
                  {(u.name || u.email)[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{u.name || u.email}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {u.email}
                </div>
              </div>
              <Badge variant="outline" className="text-[0.7rem]">
                {u.role}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {formatRelative(u.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Quick action cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <QuickAction
          href="/admin/users"
          icon={Users}
          title="Manage users"
          description="Roles, status, promotions"
        />
        <QuickAction
          href="/admin/articles"
          icon={FileText}
          title="All articles"
          description="Feature, edit, delete, flag"
        />
        <QuickAction
          href="/admin/categories"
          icon={FolderTree}
          title="Categories"
          description="Tree, slugs, SEO"
        />
        <QuickAction
          href="/admin/settings"
          icon={UserCog}
          title="Site settings"
          description="Name, footer, social"
        />
      </div>
    </div>
  );
}

function QuickAction({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: typeof Users;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-4 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
      </div>
      <div className="mt-2 font-serif text-base font-bold">{title}</div>
      <div className="text-xs text-muted-foreground">{description}</div>
    </Link>
  );
}
