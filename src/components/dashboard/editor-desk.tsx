"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Inbox,
  Eye,
  CheckCircle2,
  CalendarClock,
  Globe2,
  XCircle,
  Flag,
  MessageSquare,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { formatDateTime, formatRelative } from "@/lib/seo";

export type EditorQueueRow = {
  id: string;
  title: string;
  slug: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    displayName: string;
    slug: string;
  };
  category: { id: string; name: string; slug: string } | null;
};

type Stats = {
  pending: number;
  underReview: number;
  approved: number;
  scheduled: number;
  published: number;
  rejected: number;
  reports: number;
  comments: number;
};

type TabKey = "QUEUE" | "REVIEWING" | "APPROVED" | "REJECTED";

export function EditorDesk({
  articles,
  stats,
}: {
  articles: EditorQueueRow[];
  stats: Stats;
}) {
  const [tab, setTab] = useState<TabKey>("QUEUE");

  const filtered = useMemo(() => {
    if (tab === "QUEUE") {
      return articles.filter(
        (a) => a.status === "SUBMITTED" || a.status === "UNDER_REVIEW"
      );
    }
    if (tab === "REVIEWING") {
      return articles.filter((a) => a.status === "UNDER_REVIEW");
    }
    if (tab === "APPROVED") {
      return articles.filter(
        (a) => a.status === "APPROVED" || a.status === "SCHEDULED"
      );
    }
    if (tab === "REJECTED") {
      return articles.filter((a) => a.status === "REJECTED");
    }
    return articles;
  }, [articles, tab]);

  return (
    <div className="space-y-6">
      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-8">
        <StatCard label="Pending" value={stats.pending} icon={Inbox} tone="amber" />
        <StatCard label="In review" value={stats.underReview} icon={Eye} tone="violet" />
        <StatCard label="Approved" value={stats.approved} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Scheduled" value={stats.scheduled} icon={CalendarClock} tone="cyan" />
        <StatCard label="Published" value={stats.published} icon={Globe2} tone="emerald" />
        <StatCard label="Rejected" value={stats.rejected} icon={XCircle} tone="rose" />
        <StatCard label="Open reports" value={stats.reports} icon={Flag} tone="rose" />
        <StatCard label="Pending comments" value={stats.comments} icon={MessageSquare} tone="amber" />
      </div>

      {/* Queue table */}
      <Card className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-6">
          <h2 className="font-serif text-lg font-bold">Editorial queue</h2>
          <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
            <TabsList>
              <TabsTrigger value="QUEUE">Queue</TabsTrigger>
              <TabsTrigger value="REVIEWING">In review</TabsTrigger>
              <TabsTrigger value="APPROVED">Approved</TabsTrigger>
              <TabsTrigger value="REJECTED">Rejected</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            Nothing in this view right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium sm:px-6">Title</th>
                  <th className="px-4 py-3 font-medium">Author</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium sm:px-6">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr
                    key={a.id}
                    className="border-b border-border/60 last:border-0 hover:bg-accent/40"
                  >
                    <td className="max-w-xs px-4 py-3 sm:px-6">
                      <Link
                        href={`/editor/articles/${a.id}`}
                        className="line-clamp-1 font-medium text-foreground hover:text-primary"
                      >
                        {a.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {a.author?.displayName ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {a.category?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatRelative(a.updatedAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-3 text-right sm:px-6">
                      <Button asChild size="sm" variant="outline" className="gap-1">
                        <Link href={`/editor/articles/${a.id}`}>
                          Review
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
