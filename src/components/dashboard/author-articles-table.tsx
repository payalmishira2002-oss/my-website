"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MoreHorizontal, Pencil, Eye, Trash2, ExternalLink } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { toast } from "sonner";
import { formatDateTime, formatNumber } from "@/lib/seo";
import type { ArticleStatus } from "@/lib/roles";

export type AuthorArticleRow = {
  id: string;
  title: string;
  slug: string;
  status: string;
  viewCount: number;
  updatedAt: string;
  category: { id: string; name: string; slug: string } | null;
};

type TabKey = "ALL" | "DRAFT" | "SUBMITTED" | "PUBLISHED" | "REJECTED";

const TABS: { key: TabKey; label: string; statuses?: ArticleStatus[] }[] = [
  { key: "ALL", label: "All" },
  { key: "DRAFT", label: "Drafts", statuses: ["DRAFT"] },
  {
    key: "SUBMITTED",
    label: "Submitted",
    statuses: ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "SCHEDULED"],
  },
  { key: "PUBLISHED", label: "Published", statuses: ["PUBLISHED"] },
  { key: "REJECTED", label: "Rejected", statuses: ["REJECTED"] },
];

export function AuthorArticlesTable({ articles }: { articles: AuthorArticleRow[] }) {
  const [tab, setTab] = useState<TabKey>("ALL");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const def = TABS.find((t) => t.key === tab);
    if (!def || !def.statuses) return articles;
    return articles.filter((a) => def.statuses!.includes(a.status as ArticleStatus));
  }, [articles, tab]);

  const counts = useMemo(() => {
    const map: Record<TabKey, number> = {
      ALL: articles.length,
      DRAFT: 0,
      SUBMITTED: 0,
      PUBLISHED: 0,
      REJECTED: 0,
    };
    for (const a of articles) {
      if (a.status === "DRAFT") map.DRAFT++;
      if (["SUBMITTED", "UNDER_REVIEW", "APPROVED", "SCHEDULED"].includes(a.status))
        map.SUBMITTED++;
      if (a.status === "PUBLISHED") map.PUBLISHED++;
      if (a.status === "REJECTED") map.REJECTED++;
    }
    return map;
  }, [articles]);

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/articles/${deleteId}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast.error(data?.error || "Failed to delete article");
        return;
      }
      toast.success("Article deleted");
      // Remove from local state without full page reload
      setDeleteId(null);
      // Soft refresh: simplest is to reload
      window.location.reload();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
        <TabsList className="flex w-full flex-wrap justify-start h-auto">
          {TABS.map((t) => (
            <TabsTrigger key={t.key} value={t.key} className="gap-2">
              <span>{t.label}</span>
              <span className="rounded bg-muted-foreground/15 px-1.5 py-0.5 text-[0.65rem] font-semibold">
                {counts[t.key]}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            No articles in this view.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4 sm:pl-6">Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Views</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="pr-4 text-right sm:pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="max-w-xs pl-4 sm:pl-6">
                    <Link
                      href={`/dashboard/articles/${a.id}/edit`}
                      className="line-clamp-1 font-medium text-foreground hover:text-primary"
                    >
                      {a.title}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {a.category?.name ?? "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(a.viewCount)}
                  </TableCell>
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {formatDateTime(a.updatedAt)}
                  </TableCell>
                  <TableCell className="pr-4 text-right sm:pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Open actions</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/articles/${a.id}/edit`}>
                            <Pencil className="h-4 w-4" />
                            Edit
                          </Link>
                        </DropdownMenuItem>
                        {a.status === "PUBLISHED" ? (
                          <DropdownMenuItem asChild>
                            <Link
                              href={
                                a.category
                                  ? `/${a.category.slug}/${a.slug}`
                                  : `/article/${a.slug}`
                              }
                              target="_blank"
                            >
                              <ExternalLink className="h-4 w-4" />
                              View published
                            </Link>
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem asChild>
                            <Link href={`/dashboard/articles/${a.id}/edit`}>
                              <Eye className="h-4 w-4" />
                              Preview
                            </Link>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          disabled={a.status !== "DRAFT"}
                          onClick={() => setDeleteId(a.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete draft
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this draft?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the draft and its tags. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? "Deleting…" : "Delete draft"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
