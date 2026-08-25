"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, Tag as TagIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { toast } from "sonner";
import { slugify } from "@/lib/slug";

export type AdminTag = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  _count: { articles: number };
};

export function AdminTagsManager({ initialTags }: { initialTags: AdminTag[] }) {
  const [tags, setTags] = useState(initialTags);
  const [editing, setEditing] = useState<AdminTag | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function refresh() {
    const res = await fetch("/api/tags", { cache: "no-store" });
    const d = await res.json().catch(() => null);
    if (d?.ok && Array.isArray(d.data)) {
      setTags(d.data as AdminTag[]);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          New tag
        </Button>
      </div>

      <Card className="p-0">
        {tags.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            No tags yet. Create your first one.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {tags.map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6"
              >
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                  <TagIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{t.name}</span>
                    <code className="rounded bg-muted px-1.5 py-0.5 text-[0.7rem] text-muted-foreground">
                      /tag/{t.slug}
                    </code>
                  </div>
                  {t.description && (
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {t.description}
                    </p>
                  )}
                </div>
                <Badge variant="outline" className="text-[0.7rem]">
                  {t._count.articles} articles
                </Badge>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      setEditing(t);
                      setShowForm(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteId(t.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Form dialog */}
      <Dialog open={showForm} onOpenChange={(o) => !o && setShowForm(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit tag" : "New tag"}</DialogTitle>
            <DialogDescription>
              Tags help readers discover related articles across categories.
            </DialogDescription>
          </DialogHeader>
          <TagForm
            tag={editing}
            onSaved={() => {
              setShowForm(false);
              refresh();
            }}
            onCancel={() => setShowForm(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this tag?</AlertDialogTitle>
            <AlertDialogDescription>
              The tag will be removed from all articles. ArticleTag associations are
              cascade-deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleteId) return;
                setDeleting(true);
                try {
                  const res = await fetch(`/api/tags/${deleteId}`, {
                    method: "DELETE",
                  });
                  const d = await res.json().catch(() => null);
                  if (!res.ok || !d?.ok) {
                    toast.error(d?.error || "Failed to delete");
                    return;
                  }
                  toast.success("Tag deleted");
                  setDeleteId(null);
                  refresh();
                } finally {
                  setDeleting(false);
                }
              }}
              disabled={deleting}
              className="gap-2 bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TagForm({
  tag,
  onSaved,
  onCancel,
}: {
  tag: AdminTag | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(tag?.name ?? "");
  const [slug, setSlug] = useState(tag?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!tag);
  const [description, setDescription] = useState(tag?.description ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(name));
  }, [name, slugTouched]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
      };
      const url = tag ? `/api/tags/${tag.id}` : `/api/tags`;
      const method = tag ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (data?.errors) {
          const firstErr = Object.values(data.errors)[0];
          toast.error(firstErr || data.error || "Failed to save");
        } else {
          toast.error(data?.error || "Failed to save tag");
        }
        return;
      }
      toast.success(tag ? "Tag updated" : "Tag created");
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="tag-name" className="text-xs">Name</Label>
          <Input
            id="tag-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1"
            required
            maxLength={50}
          />
        </div>
        <div>
          <Label htmlFor="tag-slug" className="text-xs">Slug</Label>
          <Input
            id="tag-slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setSlugTouched(true);
            }}
            className="mt-1 font-mono text-xs"
            maxLength={80}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="tag-desc" className="text-xs">Description</Label>
        <Textarea
          id="tag-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 min-h-[70px]"
          maxLength={300}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {tag ? "Save changes" : "Create tag"}
        </Button>
      </DialogFooter>
    </form>
  );
}
