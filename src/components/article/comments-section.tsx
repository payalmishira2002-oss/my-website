"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";
import { Loader2, MessageSquare, Pencil, Trash2, Check, X, Heart } from "lucide-react";
import Link from "next/link";

type Comment = {
  id: string;
  content: string;
  status: string;
  createdAt: string;
  likeCount: number;
  isLiked?: boolean;
  user: { id: string; name: string | null; image: string | null };
  children?: Comment[];
};

const EDIT_WINDOW_MS = 5 * 60 * 1000;

export function CommentsSection({
  articleId,
  initialComments,
  authorUserId,
}: {
  articleId: string;
  initialComments: Comment[];
  authorUserId?: string;
}) {
  const { data: session } = useSession();
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!session || content.trim().length < 2) return;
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

  function onDelete(id: string) {
    setComments((prev) => prev.filter((c) => c.id !== id));
  }

  function onUpdate(id: string, newContent: string) {
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, content: newContent } : c))
    );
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
            <CommentItem
              key={c.id}
              comment={c}
              articleId={articleId}
              authorUserId={authorUserId}
              onDelete={onDelete}
              onUpdate={onUpdate}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function CommentItem({
  comment,
  articleId,
  authorUserId,
  onDelete,
  onUpdate,
  depth = 0,
}: {
  comment: Comment;
  articleId: string;
  authorUserId?: string;
  onDelete: (id: string) => void;
  onUpdate: (id: string, content: string) => void;
  depth?: number;
}) {
  const { data: session } = useSession();
  const [showReply, setShowReply] = useState(false);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [children, setChildren] = useState<Comment[]>(comment.children || []);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [editLoading, setEditLoading] = useState(false);
  const [liked, setLiked] = useState(comment.isLiked || false);
  const [likeCount, setLikeCount] = useState(comment.likeCount || 0);
  const [likeLoading, setLikeLoading] = useState(false);

  const isOwner = session?.user?.id === comment.user.id;
  const isArticleAuthor = authorUserId && comment.user.id === authorUserId;
  const ageMs = Date.now() - new Date(comment.createdAt).getTime();
  const canEdit = isOwner && ageMs < EDIT_WINDOW_MS;
  const canDelete = isOwner || session?.user?.role === "EDITOR" || session?.user?.role === "ADMIN";

  async function toggleLike() {
    if (!session) {
      toast.info("Sign in to like comments");
      return;
    }
    setLikeLoading(true);
    const prev = { liked, likeCount };
    // Optimistic update
    setLiked((v) => !v);
    setLikeCount((c) => c + (liked ? -1 : 1));
    try {
      const res = await fetch(`/api/comments/${comment.id}/like`, { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setLiked(data.data.liked);
        setLikeCount(data.data.likeCount);
      } else {
        setLiked(prev.liked);
        setLikeCount(prev.likeCount);
      }
    } catch {
      setLiked(prev.liked);
      setLikeCount(prev.likeCount);
    } finally {
      setLikeLoading(false);
    }
  }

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

  async function saveEdit() {
    if (editContent.trim().length < 2) return;
    setEditLoading(true);
    try {
      const res = await fetch(`/api/comments/${comment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editContent }),
      });
      const data = await res.json();
      if (data.ok) {
        onUpdate(comment.id, data.data.content);
        toast.success("Comment updated");
        setEditing(false);
      } else {
        toast.error(data.error || "Could not update");
      }
    } catch {
      toast.error("Could not update");
    } finally {
      setEditLoading(false);
    }
  }

  async function deleteComment() {
    try {
      const res = await fetch(`/api/comments/${comment.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.ok) {
        toast.success("Comment deleted");
        onDelete(comment.id);
      } else {
        toast.error(data.error || "Could not delete");
      }
    } catch {
      toast.error("Could not delete");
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
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-semibold text-sm">{comment.user.name}</span>
          {isArticleAuthor && (
            <Badge variant="secondary" className="text-[10px] py-0 px-1.5 bg-primary/10 text-primary">
              Author
            </Badge>
          )}
          <span className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleDateString()}</span>
        </div>

        {editing ? (
          <div className="mt-2 space-y-2">
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={3}
              className="resize-none text-sm"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={saveEdit} disabled={editLoading || editContent.trim().length < 2}>
                {editLoading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Check className="mr-1 h-3 w-3" />}
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setEditContent(comment.content); }}>
                <X className="mr-1 h-3 w-3" /> Cancel
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-1 text-sm text-foreground/90 whitespace-pre-wrap">{comment.content}</p>
        )}

        {!editing && (
          <div className="mt-2 flex items-center gap-3">
            <button
              onClick={toggleLike}
              disabled={likeLoading}
              className={`inline-flex items-center gap-1 text-xs font-medium transition-colors ${
                liked ? "text-rose-600" : "text-muted-foreground hover:text-rose-600"
              }`}
              aria-pressed={liked}
            >
              <Heart className={`h-3 w-3 ${liked ? "fill-current" : ""}`} />
              {likeCount > 0 && <span>{likeCount}</span>}
            </button>
            {session && (
              <button
                onClick={() => setShowReply((v) => !v)}
                className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                Reply
              </button>
            )}
            {canEdit && (
              <button
                onClick={() => { setEditing(true); setEditContent(comment.content); }}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                <Pencil className="h-3 w-3" /> Edit
              </button>
            )}
            {canDelete && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this comment?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This cannot be undone. The comment will be permanently removed.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={deleteComment}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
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
              <CommentItem
                key={child.id}
                comment={child}
                articleId={articleId}
                authorUserId={authorUserId}
                onDelete={(id) => setChildren((prev) => prev.filter((c) => c.id !== id))}
                onUpdate={(id, content) => setChildren((prev) => prev.map((c) => (c.id === id ? { ...c, content } : c)))}
                depth={depth + 1}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
