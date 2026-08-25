import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuthApi } from "@/lib/session";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthApi();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }

    const article = await db.article.findUnique({
      where: { id: params.id },
      select: { id: true, likeCount: true },
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    const existing = await db.like.findUnique({
      where: { userId_articleId: { userId: user.id, articleId: params.id } },
    });

    if (existing) {
      // Unlike
      await db.$transaction(async (tx) => {
        await tx.like.delete({ where: { id: existing.id } });
        await tx.article.update({
          where: { id: params.id },
          data: { likeCount: { decrement: 1 } },
        });
      });
      return NextResponse.json({ ok: true, data: { liked: false, likeCount: Math.max(0, article.likeCount - 1) } });
    }

    // Like
    await db.$transaction(async (tx) => {
      await tx.like.create({
        data: { userId: user.id, articleId: params.id },
      });
      await tx.article.update({
        where: { id: params.id },
        data: { likeCount: { increment: 1 } },
      });
    });
    return NextResponse.json({ ok: true, data: { liked: true, likeCount: article.likeCount + 1 } });
  } catch (err: any) {
    console.error("[like POST] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Already liked" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
