import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuthApi } from "@/lib/session";

// POST /api/comments/[id]/like — toggle like on a comment.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuthApi();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const comment = await db.comment.findUnique({ where: { id } });
    if (!comment) return NextResponse.json({ ok: false, error: "Comment not found" }, { status: 404 });

    const existing = await db.commentLike.findUnique({
      where: { userId_commentId: { userId: user.id, commentId: id } },
    });

    if (existing) {
      // Unlike
      await db.$transaction(async (tx) => {
        await tx.commentLike.delete({ where: { id: existing.id } });
        await tx.comment.update({ where: { id }, data: { likeCount: { decrement: 1 } } });
      });
      const likeCount = await db.comment.findUnique({ where: { id }, select: { likeCount: true } });
      return NextResponse.json({ ok: true, data: { liked: false, likeCount: likeCount?.likeCount ?? 0 } });
    } else {
      // Like
      await db.$transaction(async (tx) => {
        await tx.commentLike.create({ data: { userId: user.id, commentId: id } });
        await tx.comment.update({ where: { id }, data: { likeCount: { increment: 1 } } });
      });
      const likeCount = await db.comment.findUnique({ where: { id }, select: { likeCount: true } });
      return NextResponse.json({ ok: true, data: { liked: true, likeCount: likeCount?.likeCount ?? 0 } });
    }
  } catch (e) {
    console.error("[comment like POST] error:", e);
    return NextResponse.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
