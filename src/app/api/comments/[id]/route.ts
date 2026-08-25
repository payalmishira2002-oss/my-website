import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuthApi, requireRoleApi } from "@/lib/session";
import { hasRole } from "@/lib/roles";
import { audit } from "@/lib/audit";

const moderateSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "SPAM"]).optional(),
  content: z.string().min(2, "Comment is too short").max(2000).optional(),
});

const EDIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuthApi();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }

    const comment = await db.comment.findUnique({
      where: { id },
      select: { id: true, userId: true, articleId: true, status: true },
    });
    if (!comment) {
      return NextResponse.json({ ok: false, error: "Comment not found" }, { status: 404 });
    }

    const isOwner = comment.userId === user.id;
    const isModerator = hasRole(user.role, "EDITOR");
    if (!isOwner && !isModerator) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    // Decrement article.commentCount if this comment was approved
    const wasApproved = comment.status === "APPROVED";

    await db.$transaction(async (tx) => {
      await tx.comment.delete({ where: { id: comment.id } });
      if (wasApproved) {
        await tx.article.update({
          where: { id: comment.articleId },
          data: { commentCount: { decrement: 1 } },
        });
      }
    });

    if (isModerator && !isOwner) {
      await audit(user.id, "COMMENT_DELETED", "COMMENT", comment.id, { articleId: comment.articleId });
    }

    return NextResponse.json({ ok: true, data: { id: comment.id, deleted: true } });
  } catch (err) {
    console.error("[comment DELETE] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = moderateSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "_";
        if (!errors[key]) errors[key] = issue.message;
      }
      return NextResponse.json({ ok: false, error: "Validation failed", errors }, { status: 400 });
    }

    const comment = await db.comment.findUnique({
      where: { id },
      select: { id: true, status: true, articleId: true, content: true, userId: true, createdAt: true },
    });
    if (!comment) {
      return NextResponse.json({ ok: false, error: "Comment not found" }, { status: 404 });
    }

    const user = await requireAuthApi();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }

    const isOwner = comment.userId === user.id;
    const isModerator = hasRole(user.role, "EDITOR");

    // Content editing: only the owner, within the edit window.
    if (parsed.data.content !== undefined) {
      if (!isOwner) {
        return NextResponse.json({ ok: false, error: "You can only edit your own comments" }, { status: 403 });
      }
      const ageMs = Date.now() - comment.createdAt.getTime();
      if (ageMs > EDIT_WINDOW_MS) {
        return NextResponse.json({ ok: false, error: "Edit window has expired (5 minutes)" }, { status: 403 });
      }
      const updated = await db.comment.update({
        where: { id: comment.id },
        data: { content: parsed.data.content.trim() },
        include: { user: { select: { id: true, name: true, username: true, image: true } } },
      });
      return NextResponse.json({ ok: true, data: updated });
    }

    // Moderation (status change): editor+ only.
    if (parsed.data.status !== undefined) {
      if (!isModerator) {
        return NextResponse.json({ ok: false, error: "Editor role required" }, { status: 403 });
      }
      const newStatus = parsed.data.status;
      const wasApproved = comment.status === "APPROVED";

      const updated = await db.$transaction(async (tx) => {
        const c = await tx.comment.update({
          where: { id: comment.id },
          data: { status: newStatus },
          include: { user: { select: { id: true, name: true, username: true, image: true } } },
        });

        if (wasApproved && newStatus !== "APPROVED") {
          await tx.article.update({
            where: { id: comment.articleId },
            data: { commentCount: { decrement: 1 } },
          });
        } else if (!wasApproved && newStatus === "APPROVED") {
          await tx.article.update({
            where: { id: comment.articleId },
            data: { commentCount: { increment: 1 } },
          });
        }

        return c;
      });

      await audit(user.id, `COMMENT_${newStatus}`, "COMMENT", comment.id, { articleId: comment.articleId });
      return NextResponse.json({ ok: true, data: updated });
    }

    return NextResponse.json({ ok: false, error: "No valid fields to update" }, { status: 400 });
  } catch (err) {
    console.error("[comment PATCH] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
