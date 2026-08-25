"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { toast } from "sonner";
import { slugify } from "@/lib/slug";
import { calculateReadingTime } from "@/lib/reading-time";
import { renderMarkdown } from "@/lib/markdown";
import { ARTICLE_STATUS_META } from "@/lib/roles";
import {
  Save,
  Send,
  Eye,
  Pencil,
  Loader2,
  Plus,
  X,
  Upload,
  Link2,
  Clock,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Link as LinkIcon,
  Image as ImageIcon,
  Minus,
} from "lucide-react";
import Link from "next/link";

type Category = { id: string; name: string; slug: string; parentId: string | null };
type Tag = { id: string; name: string };

type InitialData = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  categoryId: string;
  featuredImage: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  status: string;
  takeaways: string | null;
  faq: string | null;
  sources: string | null;
  tags: { tag: Tag }[];
};

export function ArticleEditor({
  categories,
  existingTags,
  initial,
  mode,
}: {
  categories: Category[];
  existingTags: Tag[];
  initial?: InitialData;
  mode: "new" | "edit";
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title || "");
  const [slug, setSlug] = useState(initial?.slug || "");
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [excerpt, setExcerpt] = useState(initial?.excerpt || "");
  const [content, setContent] = useState(initial?.content || "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId || "");
  const [featuredImage, setFeaturedImage] = useState(initial?.featuredImage || "");
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription || "");
  const [canonicalUrl, setCanonicalUrl] = useState(initial?.canonicalUrl || "");
  const [tagInput, setTagInput] = useState("");
  const [selectedTags, setSelectedTags] = useState<Tag[]>(initial?.tags?.map((t) => t.tag) || []);
  const [takeaways, setTakeaways] = useState<string[]>(initial?.takeaways ? JSON.parse(initial.takeaways) : []);
  const [faq, setFaq] = useState<{ q: string; a: string }[]>(initial?.faq ? JSON.parse(initial.faq) : []);
  const [sources, setSources] = useState<{ title: string; url?: string }[]>(initial?.sources ? JSON.parse(initial.sources) : []);
  const [status, setStatus] = useState(initial?.status || "DRAFT");
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [articleId, setArticleId] = useState(initial?.id || null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Markdown toolbar: insert/replace text at cursor position.
  const insertMarkdown = useCallback((before: string, after: string = "", placeholder: string = "") => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selectedText = content.slice(start, end) || placeholder;
    const newText = content.slice(0, start) + before + selectedText + after + content.slice(end);
    setContent(newText);
    // Restore cursor/selection after React re-renders.
    requestAnimationFrame(() => {
      ta.focus();
      const newStart = start + before.length;
      const newEnd = newStart + selectedText.length;
      ta.setSelectionRange(newStart, newEnd);
    });
  }, [content]);

  // Insert a line-prefix markdown (e.g. "## " or "- " or "> ") at line start.
  const insertLinePrefix = useCallback((prefix: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const lineStart = content.lastIndexOf("\n", start - 1) + 1;
    const newText = content.slice(0, lineStart) + prefix + content.slice(lineStart);
    setContent(newText);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }, [content]);

  // Insert a horizontal rule on its own line.
  const insertHr = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const insert = "\n\n---\n\n";
    const newText = content.slice(0, start) + insert + content.slice(start);
    setContent(newText);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + insert.length, start + insert.length);
    });
  }, [content]);

  // Insert a link at cursor.
  const insertLink = useCallback(() => {
    const url = window.prompt("Enter URL:", "https://");
    if (!url) return;
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selectedText = content.slice(start, end) || "link text";
    const insert = `[${selectedText}](${url})`;
    const newText = content.slice(0, start) + insert + content.slice(end);
    setContent(newText);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + insert.length, start + insert.length);
    });
  }, [content]);

  // Insert an image at cursor (URL prompt). Upload goes through the sidebar upload button.
  const insertImageAtCursor = useCallback(() => {
    const url = window.prompt("Image URL:", "https://");
    if (!url) return;
    const alt = window.prompt("Alt text (describe the image):", "") || "";
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const insert = `\n\n![${alt}](${url})\n\n`;
    const newText = content.slice(0, start) + insert + content.slice(start);
    setContent(newText);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + insert.length, start + insert.length);
    });
  }, [content]);

  const readingTime = calculateReadingTime(content);
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const statusMeta = ARTICLE_STATUS_META[status as keyof typeof ARTICLE_STATUS_META];

  // Auto-slug from title
  useEffect(() => {
    if (!slugEdited && title) {
      setSlug(slugify(title));
    }
  }, [title, slugEdited]);

  // Autosave (only in edit mode with existing id, or after first save creates one)
  const doSave = useCallback(async (asDraft: boolean) => {
    if (!title.trim()) {
      toast.error("Title is required");
      return false;
    }
    if (!content.trim()) {
      toast.error("Content is required");
      return false;
    }
    if (!categoryId) {
      toast.error("Please select a category");
      return false;
    }
    setSaving(true);
    try {
      const body = {
        title,
        slug: slug || slugify(title),
        excerpt: excerpt || undefined,
        content,
        categoryId,
        featuredImage: featuredImage || undefined,
        seoTitle: seoTitle || undefined,
        seoDescription: seoDescription || undefined,
        canonicalUrl: canonicalUrl || undefined,
        tags: selectedTags.map((t) => t.name),
        takeaways,
        faq,
        sources,
      };
      const url = articleId ? `/api/articles/${articleId}` : "/api/articles";
      const method = articleId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.ok) {
        if (!articleId) setArticleId(data.data.id);
        if (asDraft && data.data.status) setStatus(data.data.status);
        setLastSaved(new Date());
        if (mode === "new") {
          toast.success("Draft saved");
          router.replace(`/dashboard/articles/${data.data.id}/edit`);
        } else {
          toast.success("Saved");
        }
        return true;
      } else {
        toast.error(data.error || "Save failed", { description: data.errors ? Object.values(data.errors).join(", ") : undefined });
        return false;
      }
    } catch {
      toast.error("Save failed");
      return false;
    } finally {
      setSaving(false);
    }
  }, [articleId, title, slug, excerpt, content, categoryId, featuredImage, seoTitle, seoDescription, canonicalUrl, selectedTags, takeaways, faq, sources, mode, router]);

  // Autosave every 30s if there's an articleId and content changed
  useEffect(() => {
    if (!articleId) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      doSave(false);
    }, 30000);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [title, content, excerpt, categoryId, articleId, doSave]);

  async function submit() {
    const ok = await doSave(false);
    if (!ok || !articleId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/articles/${articleId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "SUBMITTED" }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Submitted for review!", { description: "An editor will review your article." });
        setStatus("SUBMITTED");
        router.refresh();
      } else {
        toast.error(data.error || "Could not submit");
      }
    } catch {
      toast.error("Could not submit");
    } finally {
      setSubmitting(false);
    }
  }

  function addTag() {
    const name = tagInput.trim();
    if (!name) return;
    if (selectedTags.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      setTagInput("");
      return;
    }
    // Find existing or create new tag object
    const existing = existingTags.find((t) => t.name.toLowerCase() === name.toLowerCase());
    setSelectedTags([...selectedTags, existing || { id: "new-" + name, name }]);
    setTagInput("");
  }

  async function uploadImage(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.ok) {
        setFeaturedImage(data.data.fileUrl);
        toast.success("Image uploaded");
      } else {
        toast.error(data.error || "Upload failed");
      }
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const previewHtml = showPreview ? renderMarkdown(content) : "";

  const canSubmit = status === "DRAFT" || status === "REJECTED";

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="font-serif text-2xl font-bold">{mode === "new" ? "New article" : "Edit article"}</h1>
          <Badge variant="outline" className={statusMeta?.color}>{statusMeta?.label || status}</Badge>
        </div>
        <div className="flex items-center gap-2">
          {lastSaved && <span className="text-xs text-muted-foreground hidden sm:inline">Saved {lastSaved.toLocaleTimeString()}</span>}
          <Button variant="outline" size="sm" onClick={() => setShowPreview((v) => !v)}>
            {showPreview ? <><Pencil className="mr-1 h-4 w-4" /> Edit</> : <><Eye className="mr-1 h-4 w-4" /> Preview</>}
          </Button>
          <Button variant="outline" size="sm" onClick={() => doSave(false)} disabled={saving}>
            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
            Save draft
          </Button>
          {canSubmit && (
            <Button size="sm" onClick={submit} disabled={submitting || !articleId}>
              {submitting ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Send className="mr-1 h-4 w-4" />}
              Submit for review
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Main editor */}
        <div className="space-y-4 min-w-0">
          {showPreview ? (
            <Card>
              <CardContent className="p-6">
                <h1 className="font-serif text-3xl font-bold mb-4">{title || "Untitled"}</h1>
                {excerpt && <p className="text-lg text-muted-foreground mb-6">{excerpt}</p>}
                <div className="prose-editorial" dangerouslySetInnerHTML={{ __html: previewHtml }} />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="space-y-4 p-4 sm:p-6">
                <div>
                  <Label htmlFor="title" className="sr-only">Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Article title…"
                    className="border-0 px-0 font-serif text-2xl sm:text-3xl font-bold focus-visible:ring-0 placeholder:text-muted-foreground/40"
                  />
                </div>
                <div>
                  <Label htmlFor="slug" className="text-xs text-muted-foreground">URL slug</Label>
                  <Input
                    id="slug"
                    value={slug}
                    onChange={(e) => { setSlug(e.target.value); setSlugEdited(true); }}
                    placeholder="url-slug"
                    className="font-mono text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="excerpt" className="text-xs text-muted-foreground">Excerpt / summary</Label>
                  <Textarea
                    id="excerpt"
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="A one or two sentence summary that appears in listings and search results…"
                    rows={2}
                    className="resize-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="content" className="text-xs text-muted-foreground">Content (Markdown)</Label>
                    <span className="text-xs text-muted-foreground">{wordCount} words · {readingTime} min read</span>
                  </div>
                  {/* Markdown toolbar */}
                  <div className="flex flex-wrap items-center gap-0.5 rounded-t-md border border-b-0 border-border bg-secondary/40 px-1.5 py-1">
                    <ToolbarButton title="Heading 2" onClick={() => insertLinePrefix("## ")}><Heading2 className="h-4 w-4" /></ToolbarButton>
                    <ToolbarButton title="Heading 3" onClick={() => insertLinePrefix("### ")}><Heading3 className="h-4 w-4" /></ToolbarButton>
                    <ToolbarDivider />
                    <ToolbarButton title="Bold" onClick={() => insertMarkdown("**", "**", "bold text")}><Bold className="h-4 w-4" /></ToolbarButton>
                    <ToolbarButton title="Italic" onClick={() => insertMarkdown("*", "*", "italic text")}><Italic className="h-4 w-4" /></ToolbarButton>
                    <ToolbarButton title="Inline code" onClick={() => insertMarkdown("`", "`", "code")}><Code className="h-4 w-4" /></ToolbarButton>
                    <ToolbarDivider />
                    <ToolbarButton title="Bullet list" onClick={() => insertLinePrefix("- ")}><List className="h-4 w-4" /></ToolbarButton>
                    <ToolbarButton title="Numbered list" onClick={() => insertLinePrefix("1. ")}><ListOrdered className="h-4 w-4" /></ToolbarButton>
                    <ToolbarButton title="Quote" onClick={() => insertLinePrefix("> ")}><Quote className="h-4 w-4" /></ToolbarButton>
                    <ToolbarDivider />
                    <ToolbarButton title="Link" onClick={insertLink}><LinkIcon className="h-4 w-4" /></ToolbarButton>
                    <ToolbarButton title="Insert image" onClick={insertImageAtCursor}><ImageIcon className="h-4 w-4" /></ToolbarButton>
                    <ToolbarButton title="Horizontal rule" onClick={insertHr}><Minus className="h-4 w-4" /></ToolbarButton>
                  </div>
                  <Textarea
                    ref={textareaRef}
                    id="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={"Write your article in Markdown…\n\n## A heading\n\nA paragraph with **bold** and *italic*.\n\n- A list item\n\n> A quote\n\n```\ncode block\n```"}
                    rows={20}
                    className="font-mono text-sm leading-relaxed resize-y scrollbar-editorial rounded-t-none"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Collapsible rich content sections */}
          <Accordion type="multiple" className="rounded-xl border border-border bg-card">
            <AccordionItem value="takeaways" className="border-b-0">
              <AccordionTrigger className="px-4 py-3 hover:no-underline"><span className="font-serif font-semibold">Key takeaways ({takeaways.length})</span></AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="space-y-2">
                  {takeaways.map((t, i) => (
                    <div key={i} className="flex gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary text-sm font-bold">{i + 1}</span>
                      <Input value={t} onChange={(e) => setTakeaways(takeaways.map((x, j) => j === i ? e.target.value : x))} className="text-sm" />
                      <Button variant="ghost" size="icon" onClick={() => setTakeaways(takeaways.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => setTakeaways([...takeaways, ""])}><Plus className="mr-1 h-4 w-4" /> Add takeaway</Button>
                </div>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="faq" className="border-b-0">
              <AccordionTrigger className="px-4 py-3 hover:no-underline"><span className="font-serif font-semibold">FAQ ({faq.length})</span></AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="space-y-3">
                  {faq.map((f, i) => (
                    <div key={i} className="space-y-2 rounded-md border border-border p-3">
                      <div className="flex gap-2">
                        <Input value={f.q} onChange={(e) => setFaq(faq.map((x, j) => j === i ? { ...x, q: e.target.value } : x))} placeholder="Question" className="text-sm" />
                        <Button variant="ghost" size="icon" onClick={() => setFaq(faq.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                      </div>
                      <Textarea value={f.a} onChange={(e) => setFaq(faq.map((x, j) => j === i ? { ...x, a: e.target.value } : x))} placeholder="Answer" rows={2} className="text-sm resize-none" />
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => setFaq([...faq, { q: "", a: "" }])}><Plus className="mr-1 h-4 w-4" /> Add FAQ</Button>
                </div>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="sources" className="border-b-0">
              <AccordionTrigger className="px-4 py-3 hover:no-underline"><span className="font-serif font-semibold">Sources ({sources.length})</span></AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="space-y-2">
                  {sources.map((s, i) => (
                    <div key={i} className="flex gap-2">
                      <Input value={s.title} onChange={(e) => setSources(sources.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} placeholder="Source title" className="text-sm" />
                      <Input value={s.url || ""} onChange={(e) => setSources(sources.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} placeholder="URL (optional)" className="text-sm" />
                      <Button variant="ghost" size="icon" onClick={() => setSources(sources.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => setSources([...sources, { title: "", url: "" }])}><Plus className="mr-1 h-4 w-4" /> Add source</Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="font-serif text-base">Publish</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground">Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {categories.filter((c) => !c.parentId).map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                    {categories.filter((c) => c.parentId).map((c) => {
                      const parent = categories.find((p) => p.id === c.parentId);
                      return <SelectItem key={c.id} value={c.id}>{parent?.name} → {c.name}</SelectItem>;
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Tags</Label>
                <div className="mt-1 flex flex-wrap gap-1 mb-2">
                  {selectedTags.map((t) => (
                    <Badge key={t.id} variant="secondary" className="gap-1">
                      {t.name}
                      <button onClick={() => setSelectedTags(selectedTags.filter((x) => x.id !== t.id))}><X className="h-3 w-3" /></button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                    placeholder="Add tag…"
                    className="text-sm"
                  />
                  <Button variant="outline" size="icon" onClick={addTag}><Plus className="h-4 w-4" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="font-serif text-base">Featured image</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {featuredImage && (
                <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
                  <img src={featuredImage} alt="Featured" className="h-full w-full object-cover" />
                </div>
              )}
              <Input value={featuredImage} onChange={(e) => setFeaturedImage(e.target.value)} placeholder="Image URL" className="text-sm" />
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  disabled={uploading}
                  onClick={() => document.getElementById("file-upload")?.click()}
                >
                  {uploading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}
                  Upload
                </Button>
                <input
                  id="file-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); }}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="font-serif text-base">SEO</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground">SEO title ({seoTitle.length}/70)</Label>
                <Input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="Defaults to article title" className="text-sm mt-1" maxLength={70} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">SEO description ({seoDescription.length}/180)</Label>
                <Textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder="Defaults to excerpt" rows={2} className="text-sm mt-1 resize-none" maxLength={180} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Canonical URL</Label>
                <Input value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} placeholder="https://…" className="text-sm mt-1" />
              </div>
            </CardContent>
          </Card>

          {/* Helpful tips */}
          <Card className="bg-secondary/30">
            <CardContent className="p-4 text-xs text-muted-foreground space-y-1.5">
              <p className="font-semibold text-foreground">Markdown tips</p>
              <p><code className="rounded bg-muted px-1">## Heading</code> · <code className="rounded bg-muted px-1">**bold**</code> · <code className="rounded bg-muted px-1">*italic*</code></p>
              <p><code className="rounded bg-muted px-1">- list</code> · <code className="rounded bg-muted px-1">{'>'} quote</code> · <code className="rounded bg-muted px-1">{'```'}code{'```'}</code></p>
              <p><code className="rounded bg-muted px-1">![alt](url)</code> · <code className="rounded bg-muted px-1">[text](url)</code></p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function ToolbarButton({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground transition-colors"
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="mx-0.5 h-5 w-px bg-border" />;
}
