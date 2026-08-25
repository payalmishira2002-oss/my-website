"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Check, X, Trash2, Loader2, MessageSquare } from "lucide-react";

type Comment = {
  id: string;
  content: string;
  status: string;
  createdAt: string;
  user: { id: string; name: string | null; email: string; image: string | null };
  article: { id: string; title: string; slug: string; category: { slug: string } } | null;
};

const STATUS_TABS = ["PENDING", "APPROVED", "REJECTED", "SPAM", "ALL"] as const;
const STATUS_META: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Pending", color: "bg-amber-100 text-amber-700 border-amber-200" },
  APPROVED: { label: "Approved", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  REJECTED: { label: "Rejected", color: "bg-rose-100 text-rose-700 border-rose-200" },
  SPAM: { label: "Spam", color: "bg-slate-100 text-slate-700 border-slate-200" },
};

export function CommentsModeration({
  initialComments,
  initialCounts,
}: {
  initialComments: Comment[];
  initialCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof STATUS_TABS)[number]>("PENDING");
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [counts, setCounts] = useState(initialCounts);
  const [loading, setLoading] = useState(false);

  async function loadTab(status: (typeof STATUS_TABS)[number]) {
    setTab(status);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/comments?status=${status}`);
      const data = await res.json();
      if (data.ok) {
        setComments(data.data.comments);
        setCounts(data.data.counts);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function moderate(id: string, status: string) {
    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success(`Comment ${status.toLowerCase()}`);
        setComments((prev) => prev.filter((c) => c.id !== id));
        // Update counts
        setCounts((prev) => {
          const next = { ...prev };
          if (next.PENDING) next.PENDING = Math.max(0, next.PENDING - 1);
          next[status] = (next[status] || 0) + 1;
          return next;
        });
        router.refresh();
      } else {
        toast.error(data.error || "Update failed");
      }
    } catch {
      toast.error("Update failed");
    }
  }

  async function del(id: string) {
    try {
      const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.ok) {
        toast.success("Comment deleted");
        setComments((prev) => prev.filter((c) => c.id !== id));
        router.refresh();
      } else {
        toast.error(data.error || "Delete failed");
      }
    } catch {
      toast.error("Delete failed");
    }
  }

  const total = Object.values(counts).reduce((s, n) => s + n, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 border-b border-border">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            onClick={() => loadTab(s)}
            className={`border-b-2 -mb-px px-3 py-2 text-sm font-medium transition-colors ${
              tab === s ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {STATUS_META[s]?.label || s} ({s === "ALL" ? total : counts[s] || 0})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">
          <Loader2 className="mx-auto h-6 w-6 animate-spin" />
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center">
          <MessageSquare className="mx-auto h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">No comments in this queue.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => {
            const meta = STATUS_META[c.status] || STATUS_META.PENDING;
            return (
              <div key={c.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-9 w-9 shrink-0">
                    <AvatarImage src={c.user.image || undefined} alt={c.user.name || ""} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                      {(c.user.name || c.user.email).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">{c.user.name || "Anonymous"}</span>
                      <span className="text-xs text-muted-foreground">{c.user.email}</span>
                      <Badge variant="outline" className={meta.color}>{meta.label}</Badge>
                      <span className="text-xs text-muted-foreground">· {new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-foreground/90 whitespace-pre-wrap mb-2">{c.content}</p>
                    {c.article && (
                      <Link
                        href={`/${c.article.category.slug}/${c.article.slug}`}
                        className="text-xs text-primary hover:underline"
                      >
                        On: {c.article.title}
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    {c.status !== "APPROVED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-emerald-600 hover:text-emerald-700"
                        onClick={() => moderate(c.id, "APPROVED")}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" /> Approve
                      </Button>
                    )}
                    {c.status !== "REJECTED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-rose-600 hover:text-rose-700"
                        onClick={() => moderate(c.id, "REJECTED")}
                      >
                        <X className="mr-1 h-3.5 w-3.5" /> Reject
                      </Button>
                    )}
                    {c.status !== "SPAM" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        onClick={() => moderate(c.id, "SPAM")}
                      >
                        Mark spam
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-destructive"
                      onClick={() => del(c.id)}
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                    </Button>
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
