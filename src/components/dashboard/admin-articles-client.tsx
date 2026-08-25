"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ARTICLE_STATUS_META } from "@/lib/roles";
import { formatRelative, formatNumber } from "@/lib/seo";
import { Eye, Pencil, Star, Flame, Sparkles, Trash2 } from "lucide-react";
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
  isFeatured: boolean;
  isTrending: boolean;
  isEditorPick: boolean;
  updatedAt: Date;
  author: { displayName: string };
  category: { name: string; slug: string };
};

const STATUSES = ["ALL", "DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "REJECTED"];

export function AdminArticlesClient({
  articles,
  categories,
  authors,
}: {
  articles: Article[];
  categories: { id: string; name: string }[];
  authors: { id: string; displayName: string }[];
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [authorFilter, setAuthorFilter] = useState("ALL");

  const filtered = articles.filter((a) => {
    if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
    if (categoryFilter !== "ALL" && a.category.name !== categoryFilter) return false;
    if (authorFilter !== "ALL" && a.author.displayName !== authorFilter) return false;
    return true;
  });

  async function toggleFlag(id: string, flag: "isFeatured" | "isTrending" | "isEditorPick", value: boolean) {
    const res = await fetch(`/api/articles/${id}/flags`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [flag]: value }),
    });
    const data = await res.json();
    if (data.ok) {
      toast.success(`${flag.replace("is", "")} ${value ? "enabled" : "disabled"}`);
      router.refresh();
    } else {
      toast.error("Update failed");
    }
  }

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
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All categories</SelectItem>
            {categories.map((c) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={authorFilter} onValueChange={setAuthorFilter}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Author" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All authors</SelectItem>
            {authors.map((a) => <SelectItem key={a.id} value={a.displayName}>{a.displayName}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="overflow-x-auto scrollbar-editorial">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-left">
              <tr>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold hidden md:table-cell">Author</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold hidden lg:table-cell">Views</th>
                <th className="px-4 py-3 font-semibold">Flags</th>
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
                      <p className="text-xs text-muted-foreground">{a.category.name}</p>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{a.author.displayName}</td>
                    <td className="px-4 py-3"><Badge variant="outline" className={meta?.color}>{meta?.label || a.status}</Badge></td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{formatNumber(a.viewCount)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FlagToggle icon={<Star className="h-3.5 w-3.5" />} active={a.isFeatured} onChange={(v) => toggleFlag(a.id, "isFeatured", v)} title="Featured" />
                        <FlagToggle icon={<Flame className="h-3.5 w-3.5" />} active={a.isTrending} onChange={(v) => toggleFlag(a.id, "isTrending", v)} title="Trending" />
                        <FlagToggle icon={<Sparkles className="h-3.5 w-3.5" />} active={a.isEditorPick} onChange={(v) => toggleFlag(a.id, "isEditorPick", v)} title="Editor's pick" />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {a.status === "PUBLISHED" && (
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8"><Link href={`/${a.category.slug}/${a.slug}`}><Eye className="h-4 w-4" /></Link></Button>
                        )}
                        <Button asChild variant="ghost" size="icon" className="h-8 w-8"><Link href={`/dashboard/articles/${a.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete article?</AlertDialogTitle>
                              <AlertDialogDescription>This permanently deletes &quot;{a.title}&quot;.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => del(a.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No articles match these filters.</p>}
    </div>
  );
}

function FlagToggle({ icon, active, onChange, title }: { icon: React.ReactNode; active: boolean; onChange: (v: boolean) => void; title: string }) {
  return (
    <button
      onClick={() => onChange(!active)}
      title={title}
      className={`grid h-7 w-7 place-items-center rounded-md transition-colors ${active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted"}`}
    >
      {icon}
    </button>
  );
}
