"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  Eye,
  Pencil,
  Trash2,
  Star,
  Flame,
  Sparkles,
  MoreHorizontal,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export type AdminArticleRow = {
  id: string;
  title: string;
  slug: string;
  status: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  isEditorPick: boolean;
  updatedAt: string;
  publishedAt: string | null;
  author: {
    id: string;
    displayName: string;
    slug: string;
    user: { name: string | null; email: string | null } | null;
  };
  category: { id: string; name: string; slug: string } | null;
};

export function AdminArticlesTable({
  initialArticles,
  categories,
}: {
  initialArticles: AdminArticleRow[];
  categories: { id: string; name: string; slug: string }[];
}) {
  const router = useRouter();
  const [articles, setArticles] = useState(initialArticles);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [authorFilter, setAuthorFilter] = useState<string>("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [flagBusy, setFlagBusy] = useState<string | null>(null);

  // Fetch on filter change.
  useEffect(() => {
    const url = new URL("/api/admin/articles", window.location.origin);
    if (statusFilter !== "ALL") url.searchParams.set("status", statusFilter);
    if (categoryFilter !== "ALL") url.searchParams.set("categoryId", categoryFilter);
    if (authorFilter.trim()) url.searchParams.set("q", authorFilter.trim());
    fetch(url.toString(), { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.data)) {
          setArticles(d.data as AdminArticleRow[]);
        }
      })
      .catch(() => {});
  }, [statusFilter, categoryFilter, authorFilter]);

  async function toggleFlag(
    article: AdminArticleRow,
    flag: "isFeatured" | "isTrending" | "isEditorPick"
  ) {
    setFlagBusy(article.id + flag);
    try {
      const res = await fetch(`/api/articles/${article.id}/flags`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [flag]: !article[flag] }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast.error(data?.error || "Failed to update flag");
        return;
      }
      toast.success(
        `${flag} ${data.data[flag] ? "enabled" : "disabled"} for "${article.title}"`
      );
      setArticles((arr) =>
        arr.map((a) =>
          a.id === article.id ? { ...a, [flag]: data.data[flag] } : a
        )
      );
    } finally {
      setFlagBusy(null);
    }
  }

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
      setArticles((arr) => arr.filter((a) => a.id !== deleteId));
      setDeleteId(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={authorFilter}
          onChange={(e) => setAuthorFilter(e.target.value)}
          placeholder="Search by title or excerpt…"
          className="max-w-xs"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="SUBMITTED">Submitted</SelectItem>
            <SelectItem value="UNDER_REVIEW">Under review</SelectItem>
            <SelectItem value="APPROVED">Approved</SelectItem>
            <SelectItem value="SCHEDULED">Scheduled</SelectItem>
            <SelectItem value="PUBLISHED">Published</SelectItem>
            <SelectItem value="REJECTED">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto text-xs text-muted-foreground">
          {articles.length} article{articles.length === 1 ? "" : "s"}
        </div>
      </div>

      {/* Table */}
      <Card className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4 sm:pl-6">Title</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Views</TableHead>
              <TableHead>Flags</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="pr-4 text-right sm:pr-6">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {articles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                  No articles match these filters.
                </TableCell>
              </TableRow>
            ) : null}
            {articles.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="max-w-xs pl-4 sm:pl-6">
                  <Link
                    href={`/dashboard/articles/${a.id}/edit`}
                    className="line-clamp-1 font-medium text-foreground hover:text-primary"
                  >
                    {a.title}
                  </Link>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  <div className="truncate">{a.author?.displayName ?? "—"}</div>
                  <div className="truncate text-xs">{a.author?.user?.email ?? ""}</div>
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
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    <FlagToggle
                      active={a.isFeatured}
                      onClick={() => toggleFlag(a, "isFeatured")}
                      busy={flagBusy === a.id + "isFeatured"}
                      icon={Star}
                      label="Featured"
                    />
                    <FlagToggle
                      active={a.isTrending}
                      onClick={() => toggleFlag(a, "isTrending")}
                      busy={flagBusy === a.id + "isTrending"}
                      icon={Flame}
                      label="Trending"
                    />
                    <FlagToggle
                      active={a.isEditorPick}
                      onClick={() => toggleFlag(a, "isEditorPick")}
                      busy={flagBusy === a.id + "isEditorPick"}
                      icon={Sparkles}
                      label="Editor's pick"
                    />
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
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
                      {a.status === "PUBLISHED" && a.category ? (
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/${a.category.slug}/${a.slug}`}
                            target="_blank"
                          >
                            <ExternalLink className="h-4 w-4" />
                            View published
                          </Link>
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuItem asChild>
                        <Link href={`/editor/articles/${a.id}`}>
                          <Eye className="h-4 w-4" />
                          Open in editor desk
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDeleteId(a.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete article
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this article?</AlertDialogTitle>
            <AlertDialogDescription>
              As an admin, you can delete any article regardless of status. This is
              permanent and will remove all comments, likes, and bookmarks associated
              with it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function FlagToggle({
  active,
  onClick,
  busy,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  busy: boolean;
  icon: typeof Star;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      title={`${label}: ${active ? "ON" : "OFF"}`}
      className={`inline-flex h-6 items-center gap-1 rounded-full border px-1.5 text-[0.65rem] font-medium transition-colors ${
        active
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-border bg-muted/50 text-muted-foreground hover:bg-accent"
      }`}
    >
      <Icon className="h-3 w-3" />
      <span className="sr-only">{label}</span>
    </button>
  );
}
