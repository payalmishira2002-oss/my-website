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
      select: { id: true },
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    const existing = await db.bookmark.findUnique({
      where: { userId_articleId: { userId: user.id, articleId: params.id } },
    });

    if (existing) {
      await db.bookmark.delete({ where: { id: existing.id } });
      return NextResponse.json({ ok: true, data: { bookmarked: false } });
    }

    await db.bookmark.create({
      data: { userId: user.id, articleId: params.id },
    });
    return NextResponse.json({ ok: true, data: { bookmarked: true } });
  } catch (err: any) {
    console.error("[bookmark POST] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Already bookmarked" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
