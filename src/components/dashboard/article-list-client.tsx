"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { ARTICLE_STATUS_META } from "@/lib/roles";
import { formatRelative } from "@/lib/seo";
import { PenLine, Eye, MoreHorizontal, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type Article = {
  id: string;
  title: string;
  slug: string;
  status: string;
  viewCount: number;
  updatedAt: Date;
  category: { name: string; slug: string };
};

const FILTERS = ["ALL", "DRAFT", "SUBMITTED", "UNDER_REVIEW", "PUBLISHED", "REJECTED"] as const;

export function ArticleListClient({ articles }: { articles: Article[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");

  const filtered = filter === "ALL" ? articles : articles.filter((a) => a.status === filter);

  async function del(id: string) {
    const res = await fetch(`/api/articles/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.ok) {
      toast.success("Article deleted");
      router.refresh();
    } else {
      toast.error(data.error || "Could not delete");
    }
  }

  return (
    <>
      <PageHeader title="My articles" description={`${articles.length} total`}>
        <Button asChild><Link href="/dashboard/articles/new"><PenLine className="mr-2 h-4 w-4" /> New article</Link></Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-1 border-b border-border">
        {FILTERS.map((f) => {
          const count = f === "ALL" ? articles.length : articles.filter((a) => a.status === f).length;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`border-b-2 -mb-px px-3 py-2 text-sm font-medium transition-colors ${
                filter === f ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.replace("_", " ")} <span className="ml-1 text-xs opacity-60">({count})</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center">
          <p className="text-sm text-muted-foreground">No articles in this filter.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="overflow-x-auto scrollbar-editorial">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold hidden sm:table-cell">Category</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold hidden md:table-cell">Views</th>
                  <th className="px-4 py-3 font-semibold hidden md:table-cell">Updated</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((a) => {
                  const meta = ARTICLE_STATUS_META[a.status as keyof typeof ARTICLE_STATUS_META];
                  return (
                    <tr key={a.id} className="hover:bg-secondary/30">
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/articles/${a.id}/edit`} className="font-medium hover:text-primary line-clamp-1">{a.title}</Link>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">{a.category.name}</td>
                      <td className="px-4 py-3"><Badge variant="outline" className={meta?.color}>{meta?.label || a.status}</Badge></td>
                      <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{a.viewCount}</td>
                      <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{formatRelative(a.updatedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {a.status === "PUBLISHED" && (
                            <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                              <Link href={`/${a.category.slug}/${a.slug}`}><Eye className="h-4 w-4" /></Link>
                            </Button>
                          )}
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <Link href={`/dashboard/articles/${a.id}/edit`}><PenLine className="h-4 w-4" /></Link>
                          </Button>
                          {(a.status === "DRAFT" || a.status === "REJECTED") && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete this draft?</AlertDialogTitle>
                                  <AlertDialogDescription>This cannot be undone. The article &quot;{a.title}&quot; will be permanently removed.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => del(a.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
