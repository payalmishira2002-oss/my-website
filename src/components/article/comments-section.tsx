"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Loader2, MessageSquare } from "lucide-react";
import Link from "next/link";

type Comment = {
  id: string;
  content: string;
  status: string;
  createdAt: string;
  user: { id: string; name: string | null; image: string | null };
  children?: Comment[];
};

export function CommentsSection({
  articleId,
  initialComments,
}: {
  articleId: string;
  initialComments: Comment[];
}) {
  const { data: session } = useSession();
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();

  async function submit() {
    if (!session) {
      toast.info("Sign in to comment");
      return;
    }
    if (content.trim().length < 2) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/articles/${articleId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId, content }),
      });
      const data = await res.json();
      if (data.ok) {
        if (data.data.status === "APPROVED") {
          setComments((prev) => [data.data, ...prev]);
        }
        toast.success(data.data.status === "APPROVED" ? "Comment posted" : "Comment submitted for review");
        setContent("");
      } else {
        toast.error(data.error || "Could not post comment");
      }
    } catch {
      toast.error("Could not post comment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-12 border-t border-border pt-8" id="comments">
      <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        Comments ({comments.length})
      </h2>

      {/* Composer */}
      <div className="mt-6 flex gap-3">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarImage src={session?.user?.image || undefined} alt="" />
          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
            {session?.user?.name?.charAt(0).toUpperCase() || "?"}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-2">
          {session ? (
            <>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your perspective…"
                rows={3}
                className="resize-none"
              />
              <div className="flex justify-end">
                <Button onClick={submit} disabled={loading || content.trim().length < 2} size="sm">
                  {loading && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                  Post comment
                </Button>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              <Link href="/login?callbackUrl=/" className="text-primary font-medium hover:underline">Sign in</Link> to join the conversation.
            </div>
          )}
        </div>
      </div>

      {/* List */}
      {comments.length === 0 ? (
        <p className="mt-8 text-center text-sm text-muted-foreground py-8">
          No comments yet. Be the first to share your thoughts.
        </p>
      ) : (
        <div className="mt-8 space-y-6">
          {comments.map((c) => (
            <CommentItem key={c.id} comment={c} articleId={articleId} />
          ))}
        </div>
      )}
    </section>
  );
}

function CommentItem({ comment, articleId, depth = 0 }: { comment: Comment; articleId: string; depth?: number }) {
  const { data: session } = useSession();
  const [showReply, setShowReply] = useState(false);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [children, setChildren] = useState<Comment[]>(comment.children || []);

  async function submitReply() {
    if (!session || reply.trim().length < 2) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/articles/${articleId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId, content: reply, parentId: comment.id }),
      });
      const data = await res.json();
      if (data.ok) {
        if (data.data.status === "APPROVED") {
          setChildren((prev) => [...prev, data.data]);
        }
        toast.success(data.data.status === "APPROVED" ? "Reply posted" : "Reply submitted for review");
        setReply("");
        setShowReply(false);
      } else {
        toast.error(data.error || "Could not post reply");
      }
    } catch {
      toast.error("Could not post reply");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`flex gap-3 ${depth > 0 ? "ml-10 border-l border-border pl-4" : ""}`}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarImage src={comment.user.image || undefined} alt="" />
        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
          {comment.user.name?.charAt(0).toUpperCase() || "?"}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="font-semibold text-sm">{comment.user.name}</span>
          <span className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleDateString()}</span>
        </div>
        <p className="mt-1 text-sm text-foreground/90 whitespace-pre-wrap">{comment.content}</p>
        {session && (
          <button
            onClick={() => setShowReply((v) => !v)}
            className="mt-2 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            Reply
          </button>
        )}
        {showReply && (
          <div className="mt-2 space-y-2">
            <Textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder={`Reply to ${comment.user.name}…`}
              rows={2}
              className="resize-none text-sm"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={submitReply} disabled={loading || reply.trim().length < 2}>
                {loading && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                Reply
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowReply(false)}>Cancel</Button>
            </div>
          </div>
        )}
        {children.length > 0 && (
          <div className="mt-4 space-y-4">
            {children.map((child) => (
              <CommentItem key={child.id} comment={child} articleId={articleId} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
