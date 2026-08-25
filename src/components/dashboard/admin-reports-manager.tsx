"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Eye,
  CheckCircle2,
  XCircle,
  Inbox,
  Loader2,
  ExternalLink,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/dashboard/stat-card";
import { toast } from "sonner";
import { formatRelative } from "@/lib/seo";

export type AdminReportRow = {
  id: string;
  reason: string;
  description: string | null;
  status: string;
  createdAt: string;
  article: {
    id: string;
    title: string;
    slug: string;
    category: { slug: string } | null;
  } | null;
  reporter: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
  } | null;
  handler: {
    id: string;
    name: string | null;
    image: string | null;
  } | null;
};

type StatusFilter = "ALL" | "OPEN" | "REVIEWING" | "RESOLVED" | "DISMISSED";

const STATUS_TONES: Record<string, string> = {
  OPEN: "border-amber-200 bg-amber-100 text-amber-800",
  REVIEWING: "border-cyan-200 bg-cyan-100 text-cyan-800",
  RESOLVED: "border-emerald-200 bg-emerald-100 text-emerald-800",
  DISMISSED: "border-slate-200 bg-slate-100 text-slate-700",
};

export function AdminReportsManager({
  initialReports,
}: {
  initialReports: AdminReportRow[];
}) {
  const [reports, setReports] = useState(initialReports);
  const [filter, setFilter] = useState<StatusFilter>("OPEN");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const url = new URL("/api/reports", window.location.origin);
    if (filter !== "ALL") url.searchParams.set("status", filter);
    fetch(url.toString(), { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.data)) {
          setReports(d.data as AdminReportRow[]);
        }
      })
      .catch(() => {});
  }, [filter]);

  async function updateStatus(id: string, status: string) {
    setBusy(id + status);
    try {
      const res = await fetch(`/api/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok || !d?.ok) {
        toast.error(d?.error || "Failed to update report");
        return;
      }
      toast.success(`Report marked as ${status.toLowerCase()}`);
      setReports((arr) =>
        arr.map((r) => (r.id === id ? { ...r, status } : r))
      );
    } finally {
      setBusy(null);
    }
  }

  const open = reports.filter((r) => r.status === "OPEN").length;
  const reviewing = reports.filter((r) => r.status === "REVIEWING").length;
  const resolved = reports.filter((r) => r.status === "RESOLVED").length;
  const dismissed = reports.filter((r) => r.status === "DISMISSED").length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open" value={open} icon={Inbox} tone="amber" />
        <StatCard label="Reviewing" value={reviewing} icon={Eye} tone="cyan" />
        <StatCard label="Resolved" value={resolved} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Dismissed" value={dismissed} icon={XCircle} tone="slate" />
      </div>

      <Tabs
        value={filter}
        onValueChange={(v) => setFilter(v as StatusFilter)}
      >
        <TabsList className="flex w-fit">
          <TabsTrigger value="OPEN">Open</TabsTrigger>
          <TabsTrigger value="REVIEWING">Reviewing</TabsTrigger>
          <TabsTrigger value="RESOLVED">Resolved</TabsTrigger>
          <TabsTrigger value="DISMISSED">Dismissed</TabsTrigger>
          <TabsTrigger value="ALL">All</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4 sm:pl-6">Article</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Reporter</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Filed</TableHead>
              <TableHead className="pr-4 text-right sm:pr-6">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                  No reports in this view.
                </TableCell>
              </TableRow>
            ) : null}
            {reports.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="max-w-xs pl-4 sm:pl-6">
                  {r.article ? (
                    <Link
                      href={
                        r.article.category
                          ? `/${r.article.category.slug}/${r.article.slug}`
                          : `/article/${r.article.slug}`
                      }
                      target="_blank"
                      className="line-clamp-1 font-medium text-foreground hover:text-primary"
                    >
                      {r.article.title}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">No article</span>
                  )}
                </TableCell>
                <TableCell>
                  <div>
                    <Badge variant="outline" className="text-[0.65rem]">
                      {r.reason}
                    </Badge>
                  </div>
                  {r.description && (
                    <p className="mt-1 line-clamp-2 max-w-xs text-xs text-muted-foreground">
                      {r.description}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6 border border-border">
                      <AvatarFallback className="bg-muted text-[0.6rem]">
                        {(r.reporter?.name || r.reporter?.username || "?")[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs text-muted-foreground">
                      {r.reporter?.name || r.reporter?.username || "Unknown"}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={`text-[0.65rem] ${STATUS_TONES[r.status]}`}
                  >
                    {r.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatRelative(r.createdAt)}
                </TableCell>
                <TableCell className="pr-4 text-right sm:pr-6">
                  <div className="flex justify-end gap-1">
                    {r.article && (
                      <Button asChild size="sm" variant="ghost">
                        <Link
                          href={
                            r.article.category
                              ? `/${r.article.category.slug}/${r.article.slug}`
                              : `/article/${r.article.slug}`
                          }
                          target="_blank"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    )}
                    <Select
                      value={r.status}
                      onValueChange={(v) => updateStatus(r.id, v)}
                      disabled={busy === r.id + r.status}
                    >
                      <SelectTrigger className="h-8 w-32 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OPEN">Open</SelectItem>
                        <SelectItem value="REVIEWING">Reviewing</SelectItem>
                        <SelectItem value="RESOLVED">Resolved</SelectItem>
                        <SelectItem value="DISMISSED">Dismissed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
