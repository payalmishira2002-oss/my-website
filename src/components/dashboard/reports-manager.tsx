"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { formatRelative } from "@/lib/seo";
import { Flag, CheckCircle2, XCircle, Eye } from "lucide-react";

type Report = {
  id: string;
  reason: string;
  description: string | null;
  status: string;
  createdAt: Date;
  article: { id: string; title: string; slug: string; category: { slug: string } } | null;
  reporter: { name: string | null; email: string };
  handler: { name: string | null } | null;
};

const REASON_LABELS: Record<string, string> = {
  SPAM: "Spam",
  INCORRECT_INFO: "Incorrect info",
  COPYRIGHT: "Copyright",
  OFFENSIVE: "Offensive",
  OTHER: "Other",
};

const STATUS_META: Record<string, { label: string; color: string }> = {
  OPEN: { label: "Open", color: "bg-rose-100 text-rose-700 border-rose-200" },
  REVIEWING: { label: "Reviewing", color: "bg-amber-100 text-amber-700 border-amber-200" },
  RESOLVED: { label: "Resolved", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  DISMISSED: { label: "Dismissed", color: "bg-slate-100 text-slate-600 border-slate-200" },
};

export function ReportsManager({ reports }: { reports: Report[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState("OPEN");

  const filtered = filter === "ALL" ? reports : reports.filter((r) => r.status === filter);

  async function update(id: string, status: string) {
    const res = await fetch(`/api/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (data.ok) {
      toast.success(`Marked as ${status.toLowerCase()}`);
      router.refresh();
    } else {
      toast.error("Update failed");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 border-b border-border">
        {["OPEN", "REVIEWING", "RESOLVED", "DISMISSED", "ALL"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`border-b-2 -mb-px px-3 py-2 text-sm font-medium transition-colors ${
              filter === s ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {s} ({reports.filter((r) => s === "ALL" || r.status === s).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center text-muted-foreground">
          <Flag className="mx-auto h-10 w-10 text-muted-foreground/40 mb-3" />
          No reports in this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => {
            const meta = STATUS_META[r.status] || STATUS_META.OPEN;
            return (
              <div key={r.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">{REASON_LABELS[r.reason] || r.reason}</Badge>
                      <Badge variant="outline" className={meta.color}>{meta.label}</Badge>
                      <span className="text-xs text-muted-foreground">{formatRelative(r.createdAt)}</span>
                    </div>
                    {r.article ? (
                      <Link href={`/${r.article.category.slug}/${r.article.slug}`} className="font-medium hover:text-primary line-clamp-1">
                        {r.article.title}
                      </Link>
                    ) : (
                      <p className="font-medium">Article deleted</p>
                    )}
                    {r.description && <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">Reported by {r.reporter.name || r.reporter.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {r.article && (
                      <Button asChild variant="ghost" size="sm"><Link href={`/${r.article.category.slug}/${r.article.slug}`}><Eye className="mr-1 h-4 w-4" /> View</Link></Button>
                    )}
                    {r.status === "OPEN" && (
                      <Button variant="outline" size="sm" onClick={() => update(r.id, "REVIEWING")}>Start</Button>
                    )}
                    {r.status !== "RESOLVED" && (
                      <Button variant="outline" size="sm" className="text-emerald-600" onClick={() => update(r.id, "RESOLVED")}><CheckCircle2 className="mr-1 h-4 w-4" /> Resolve</Button>
                    )}
                    {r.status !== "DISMISSED" && (
                      <Button variant="outline" size="sm" className="text-muted-foreground" onClick={() => update(r.id, "DISMISSED")}><XCircle className="mr-1 h-4 w-4" /> Dismiss</Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
