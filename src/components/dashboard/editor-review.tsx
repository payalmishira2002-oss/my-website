"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  CheckCircle2,
  Globe2,
  CalendarClock,
  XCircle,
  ArrowLeft,
  Loader2,
  User as UserIcon,
  Tag as TagIcon,
  FileText,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/seo";

export type EditorReviewData = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  contentHtml: string | null;
  content: string;
  status: string;
  rejectedReason: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  scheduledAt: string | null;
  readingTime: number;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  featuredImage: string | null;
  author: {
    id: string;
    displayName: string;
    slug: string;
    bio: string | null;
    profileImage: string | null;
    user: { name: string | null; email: string | null };
  };
  category: { id: string; name: string; slug: string } | null;
  tags: { id: string; name: string; slug: string }[];
};

type Action =
  | "UNDER_REVIEW"
  | "APPROVED"
  | "PUBLISHED"
  | "SCHEDULED"
  | "REJECTED";

export function EditorReview({ article }: { article: EditorReviewData }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState<string>("");
  const [publishNowOpen, setPublishNowOpen] = useState(false);

  async function transition(
    status: Action,
    extra?: { rejectedReason?: string; scheduledAt?: string }
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/articles/${article.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, ...extra }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast.error(data?.error || `Failed to update status`);
        return;
      }
      toast.success(`Status updated: ${status.toLowerCase().replace("_", " ")}`);
      setRejectOpen(false);
      setScheduleOpen(false);
      setPublishNowOpen(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const wordCount = article.content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`~\-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      {/* LEFT — rendered article */}
      <div className="flex flex-col gap-4 min-w-0">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="gap-1">
            <Link href="/editor">
              <ArrowLeft className="h-4 w-4" />
              Back to desk
            </Link>
          </Button>
          <StatusBadge status={article.status} />
        </div>

        <Card className="p-0 overflow-hidden">
          {article.featuredImage && (
            <img
              src={article.featuredImage}
              alt={article.title}
              className="aspect-[16/9] w-full object-cover"
            />
          )}
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {article.category && (
                <Badge variant="secondary">{article.category.name}</Badge>
              )}
              <span>by {article.author?.displayName ?? "Unknown"}</span>
              <span>·</span>
              <span>{formatDateTime(article.updatedAt)}</span>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-bold leading-tight">
              {article.title}
            </h1>
            {article.excerpt && (
              <p className="mt-2 text-lg text-muted-foreground">{article.excerpt}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {article.tags.map((t) => (
                <Badge key={t.id} variant="outline" className="text-[0.7rem]">
                  #{t.slug}
                </Badge>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-4 sm:p-6">
          <div
            className="prose-editorial max-h-[700px] overflow-y-auto"
            dangerouslySetInnerHTML={{
              __html: article.contentHtml || article.content,
            }}
          />
        </Card>

        {article.rejectedReason && (
          <Card className="border-rose-200 bg-rose-50 p-4 sm:p-6">
            <div className="flex items-start gap-2">
              <XCircle className="mt-0.5 h-5 w-5 text-rose-700" />
              <div>
                <h3 className="font-serif text-base font-bold text-rose-800">
                  Previously rejected
                </h3>
                <p className="mt-1 text-sm text-rose-700">
                  {article.rejectedReason}
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* RIGHT — sidebar with actions */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
        <Card className="p-4">
          <h3 className="font-serif text-base font-bold">Author</h3>
          <div className="mt-3 flex items-center gap-3">
            <Avatar className="h-10 w-10 border border-border">
              {article.author?.profileImage ? (
                <AvatarImage
                  src={article.author.profileImage}
                  alt={article.author.displayName}
                />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                {article.author?.displayName?.[0]?.toUpperCase() ?? "A"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate font-medium">
                {article.author?.displayName ?? "Unknown"}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {article.author?.user?.email}
              </div>
            </div>
          </div>
          {article.author?.bio && (
            <p className="mt-2 line-clamp-3 text-xs text-muted-foreground">
              {article.author.bio}
            </p>
          )}
          <Button asChild variant="outline" size="sm" className="mt-3 w-full gap-1">
            <Link href={`/author/${article.author?.slug}`} target="_blank">
              <UserIcon className="h-3.5 w-3.5" />
              View public profile
            </Link>
          </Button>
        </Card>

        <Card className="p-4">
          <h3 className="font-serif text-base font-bold">Article stats</h3>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <Stat icon={Clock} label="Read time" value={`${article.readingTime}m`} />
            <Stat icon={FileText} label="Words" value={String(wordCount)} />
            <Stat icon={Eye} label="Views" value={String(article.viewCount)} />
            <Stat icon={TagIcon} label="Tags" value={String(article.tags.length)} />
          </dl>
        </Card>

        <Card className="p-4">
          <h3 className="font-serif text-base font-bold">SEO</h3>
          <dl className="mt-3 flex flex-col gap-2 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">SEO title</dt>
              <dd className="text-foreground">
                {article.seoTitle || article.title}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Meta description</dt>
              <dd className="text-foreground">
                {article.seoDescription || article.excerpt || "—"}
              </dd>
            </div>
            {article.canonicalUrl && (
              <div>
                <dt className="text-xs text-muted-foreground">Canonical</dt>
                <dd className="truncate text-primary">{article.canonicalUrl}</dd>
              </div>
            )}
          </dl>
        </Card>

        {/* Action panel */}
        <Card className="p-4">
          <h3 className="font-serif text-base font-bold">Actions</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Current status:{" "}
            <span className="font-medium text-foreground">{article.status}</span>
          </p>

          <div className="mt-3 flex flex-col gap-2">
            <Button
              variant="outline"
              className="justify-start gap-2"
              onClick={() => transition("UNDER_REVIEW")}
              disabled={busy || article.status === "UNDER_REVIEW"}
            >
              <Eye className="h-4 w-4" />
              Start review
            </Button>
            <Button
              variant="outline"
              className="justify-start gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              onClick={() => transition("APPROVED")}
              disabled={busy || article.status === "APPROVED"}
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve
            </Button>
            <Button
              variant="outline"
              className="justify-start gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              onClick={() => setPublishNowOpen(true)}
              disabled={busy || article.status === "PUBLISHED"}
            >
              <Globe2 className="h-4 w-4" />
              Publish now
            </Button>
            <Button
              variant="outline"
              className="justify-start gap-2"
              onClick={() => setScheduleOpen(true)}
              disabled={busy}
            >
              <CalendarClock className="h-4 w-4" />
              Schedule…
            </Button>
            <Button
              variant="outline"
              className="justify-start gap-2 border-rose-300 text-rose-700 hover:bg-rose-50"
              onClick={() => setRejectOpen(true)}
              disabled={busy}
            >
              <XCircle className="h-4 w-4" />
              Reject / request changes
            </Button>
          </div>
        </Card>
      </aside>

      {/* Reject dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject or request changes</DialogTitle>
            <DialogDescription>
              The author will be notified and the article will move back to their drafts.
              Be specific about what needs to change.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="rejectReason" className="text-xs">
              Reason / feedback
            </Label>
            <Textarea
              id="rejectReason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. The third paragraph needs a source. The conclusion is speculative."
              className="min-h-[120px]"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRejectOpen(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                transition("REJECTED", {
                  rejectedReason: rejectReason.trim() || undefined,
                })
              }
              disabled={busy}
              className="gap-2"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Send back to author
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule dialog */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule publication</DialogTitle>
            <DialogDescription>
              The article will go live automatically at the scheduled time (UTC).
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="scheduleAt" className="text-xs">
              Publication date & time
            </Label>
            <Input
              id="scheduleAt"
              type="datetime-local"
              value={scheduleAt}
              onChange={(e) => setScheduleAt(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              You can also schedule directly while publishing.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setScheduleOpen(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!scheduleAt) {
                  toast.error("Pick a date and time first");
                  return;
                }
                const iso = new Date(scheduleAt).toISOString();
                transition("SCHEDULED", { scheduledAt: iso });
              }}
              disabled={busy}
              className="gap-2"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Publish now confirmation */}
      <AlertDialog open={publishNowOpen} onOpenChange={setPublishNowOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish this article now?</AlertDialogTitle>
            <AlertDialogDescription>
              This will make the article publicly accessible immediately. The author
              will be notified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => transition("PUBLISHED")}
              disabled={busy}
              className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Publish now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Eye;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-border bg-background/60 p-2">
      <div className="flex items-center gap-1 text-[0.65rem] uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="mt-0.5 font-serif text-base font-bold">{value}</div>
    </div>
  );
}
