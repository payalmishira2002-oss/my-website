"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { Heart, Bookmark, Share2, Flag, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ArticleActions({
  articleId,
  initialLiked,
  initialBookmarked,
  likeCount,
  title,
  url,
}: {
  articleId: string;
  initialLiked: boolean;
  initialBookmarked: boolean;
  likeCount: number;
  title: string;
  url: string;
}) {
  const { data: session } = useSession();
  const [liked, setLiked] = useState(initialLiked);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [count, setCount] = useState(likeCount);
  const [pending, startTransition] = useTransition();

  async function toggleLike() {
    if (!session) {
      toast.info("Sign in to like articles", { description: "It helps authors know what resonates." });
      return;
    }
    const prev = { liked, count };
    setLiked((v) => !v);
    setCount((c) => c + (liked ? -1 : 1));
    try {
      const res = await fetch(`/api/articles/${articleId}/like`, { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setLiked(data.data.liked);
        setCount(data.data.likeCount);
      } else throw new Error();
    } catch {
      setLiked(prev.liked);
      setCount(prev.count);
      toast.error("Could not update like");
    }
  }

  async function toggleBookmark() {
    if (!session) {
      toast.info("Sign in to bookmark articles");
      return;
    }
    const prev = bookmarked;
    setBookmarked((v) => !v);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/articles/${articleId}/bookmark`, { method: "POST" });
        const data = await res.json();
        if (data.ok) {
          setBookmarked(data.data.bookmarked);
          toast.success(data.data.bookmarked ? "Saved to bookmarks" : "Removed from bookmarks");
        } else throw new Error();
      } catch {
        setBookmarked(prev);
      }
    });
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard");
      }
    } catch {
      // user cancelled share
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant={liked ? "default" : "outline"}
        size="sm"
        onClick={toggleLike}
        disabled={pending}
        className="gap-1.5"
        aria-pressed={liked}
      >
        <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
        <span>{count}</span>
      </Button>
      <Button
        variant={bookmarked ? "default" : "outline"}
        size="sm"
        onClick={toggleBookmark}
        className="gap-1.5"
        aria-pressed={bookmarked}
      >
        <Bookmark className={`h-4 w-4 ${bookmarked ? "fill-current" : ""}`} />
        <span className="hidden sm:inline">{bookmarked ? "Saved" : "Save"}</span>
      </Button>
      <Button variant="outline" size="sm" onClick={share} className="gap-1.5">
        <Share2 className="h-4 w-4" />
        <span className="hidden sm:inline">Share</span>
      </Button>
      <ReportDialog articleId={articleId} />
    </div>
  );
}

function ReportDialog({ articleId }: { articleId: string }) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("SPAM");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!session) {
      toast.info("Sign in to report content");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/articles/${articleId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId, reason, description }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Report submitted", { description: "Our editors will review it." });
        setOpen(false);
        setDescription("");
      } else {
        toast.error(data.error || "Could not submit report");
      }
    } catch {
      toast.error("Could not submit report");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
          <Flag className="h-4 w-4" />
          <span className="hidden sm:inline">Report</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this article</DialogTitle>
          <DialogDescription>
            Help us keep the platform trustworthy. Our editors review every report.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <RadioGroup value={reason} onValueChange={setReason} className="grid grid-cols-1 gap-2">
            {[
              ["SPAM", "Spam or misleading"],
              ["INCORRECT_INFO", "Incorrect information"],
              ["COPYRIGHT", "Copyright issue"],
              ["OFFENSIVE", "Offensive content"],
              ["OTHER", "Other"],
            ].map(([value, label]) => (
              <div key={value} className="flex items-center gap-2">
                <RadioGroupItem value={value} id={`r-${value}`} />
                <Label htmlFor={`r-${value}`} className="text-sm font-normal cursor-pointer">{label}</Label>
              </div>
            ))}
          </RadioGroup>
          <div className="space-y-2">
            <Label htmlFor="desc">Details (optional)</Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add any context that would help our editors…"
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={loading}>
            {loading ? "Submitting…" : "Submit report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
