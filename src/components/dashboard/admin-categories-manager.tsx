"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  ChevronRight,
  Folder,
  FolderOpen,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  parent: { id: string; name: string; slug: string } | null;
  image: string | null;
  status: string;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  _count: { articles: number };
  children: AdminCategory[];
};

export function AdminCategoriesManager({
  initialCategories,
}: {
  initialCategories: AdminCategory[];
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function refresh() {
    const res = await fetch("/api/categories?all=true", { cache: "no-store" });
    const d = await res.json().catch(() => null);
    if (d?.ok && Array.isArray(d.data)) {
      setCategories(d.data as AdminCategory[]);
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
          New category
        </Button>
      </div>

      {/* Tree */}
      <Card className="p-0">
        <ul className="divide-y divide-border">
          {categories.map((c) => (
            <li key={c.id} className="px-4 py-3 sm:px-6">
              <CategoryRow
                category={c}
                onEdit={(cat) => {
                  setEditing(cat);
                  setShowForm(true);
                }}
                onDelete={(id) => setDeleteId(id)}
              />
              {c.children && c.children.length > 0 ? (
                <ul className="mt-2 ml-4 space-y-2 border-l border-border pl-4">
                  {c.children.map((child) => (
                    <li key={child.id}>
                      <CategoryRow
                        category={child}
                        onEdit={(cat) => {
                          setEditing(cat);
                          setShowForm(true);
                        }}
                        onDelete={(id) => setDeleteId(id)}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
          {categories.length === 0 ? (
            <li className="px-6 py-10 text-center text-sm text-muted-foreground">
              No categories yet. Create your first one.
            </li>
          ) : null}
        </ul>
      </Card>

      {/* Form dialog */}
      <Dialog open={showForm} onOpenChange={(o) => !o && setShowForm(false)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit category" : "New category"}
            </DialogTitle>
            <DialogDescription>
              Categories organize the site's content. Use a clear name and slug.
            </DialogDescription>
          </DialogHeader>
          <CategoryForm
            category={editing}
            allCategories={categories}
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
            <AlertDialogTitle>Delete this category?</AlertDialogTitle>
            <AlertDialogDescription>
              This will fail if the category has articles or sub-categories —
              reassign or delete those first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleteId) return;
                setDeleting(true);
                try {
                  const res = await fetch(`/api/categories/${deleteId}`, {
                    method: "DELETE",
                  });
                  const d = await res.json().catch(() => null);
                  if (!res.ok || !d?.ok) {
                    toast.error(d?.error || "Failed to delete");
                    return;
                  }
                  toast.success("Category deleted");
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

function CategoryRow({
  category,
  onEdit,
  onDelete,
}: {
  category: AdminCategory;
  onEdit: (c: AdminCategory) => void;
  onDelete: (id: string) => void;
}) {
  const isParent = (category.children?.length ?? 0) > 0;
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0 text-muted-foreground">
        {isParent ? (
          <FolderOpen className="h-4 w-4" />
        ) : (
          <Folder className="h-4 w-4" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{category.name}</span>
          <code className="rounded bg-muted px-1.5 py-0.5 text-[0.7rem] text-muted-foreground">
            /{category.slug}
          </code>
          {category.status !== "ACTIVE" && (
            <Badge variant="outline" className="text-[0.65rem]">
              {category.status}
            </Badge>
          )}
          {category.parent && (
            <Badge variant="outline" className="text-[0.65rem]">
              child of {category.parent.name}
            </Badge>
          )}
        </div>
        {category.description && (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {category.description}
          </p>
        )}
        <div className="mt-0.5 text-xs text-muted-foreground">
          {category._count.articles} articles · order {category.sortOrder}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => onEdit(category)}
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(category.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function CategoryForm({
  category,
  allCategories,
  onSaved,
  onCancel,
}: {
  category: AdminCategory | null;
  allCategories: AdminCategory[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!category);
  const [description, setDescription] = useState(category?.description ?? "");
  const [parentId, setParentId] = useState<string>(category?.parentId ?? "");
  const [status, setStatus] = useState<string>(category?.status ?? "ACTIVE");
  const [sortOrder, setSortOrder] = useState<number>(category?.sortOrder ?? 0);
  const [seoTitle, setSeoTitle] = useState(category?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(
    category?.seoDescription ?? ""
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(name));
  }, [name, slugTouched]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: any = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
        parentId: parentId || "",
        status,
        sortOrder: Number(sortOrder) || 0,
        seoTitle: seoTitle.trim(),
        seoDescription: seoDescription.trim(),
      };
      const url = category
        ? `/api/categories/${category.id}`
        : `/api/categories`;
      const method = category ? "PATCH" : "POST";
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
          toast.error(data?.error || "Failed to save category");
        }
        return;
      }
      toast.success(category ? "Category updated" : "Category created");
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  // For parent select: only top-level categories (exclude self + descendants)
  const parentOptions = allCategories.filter((c) => {
    if (category && c.id === category.id) return false;
    return !c.parentId;
  });

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="cat-name" className="text-xs">Name</Label>
          <Input
            id="cat-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1"
            required
            maxLength={80}
          />
        </div>
        <div>
          <Label htmlFor="cat-slug" className="text-xs">Slug</Label>
          <Input
            id="cat-slug"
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
        <Label htmlFor="cat-desc" className="text-xs">Description</Label>
        <Textarea
          id="cat-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 min-h-[60px]"
          maxLength={500}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="cat-parent" className="text-xs">Parent</Label>
          <Select value={parentId} onValueChange={setParentId}>
            <SelectTrigger id="cat-parent" className="mt-1 w-full">
              <SelectValue placeholder="None (top level)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">None (top level)</SelectItem>
              {parentOptions.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="cat-status" className="text-xs">Status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger id="cat-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="HIDDEN">Hidden</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="cat-order" className="text-xs">Sort order</Label>
          <Input
            id="cat-order"
            type="number"
            min={0}
            max={9999}
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
            className="mt-1"
          />
        </div>
      </div>
      <div>
        <Label htmlFor="cat-seo-title" className="text-xs">SEO title</Label>
        <Input
          id="cat-seo-title"
          value={seoTitle}
          onChange={(e) => setSeoTitle(e.target.value)}
          className="mt-1"
          maxLength={70}
        />
      </div>
      <div>
        <Label htmlFor="cat-seo-desc" className="text-xs">SEO description</Label>
        <Textarea
          id="cat-seo-desc"
          value={seoDescription}
          onChange={(e) => setSeoDescription(e.target.value)}
          className="mt-1 min-h-[60px]"
          maxLength={180}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {category ? "Save changes" : "Create category"}
        </Button>
      </DialogFooter>
    </form>
  );
}
