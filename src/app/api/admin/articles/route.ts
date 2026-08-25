import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";

const VALID_STATUSES = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "REJECTED"];

export async function GET(req: Request) {
  try {
    const user = await requireRoleApi("EDITOR");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Editor role required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const authorId = searchParams.get("authorId");
    const categoryId = searchParams.get("categoryId");
    const q = searchParams.get("q");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50", 10) || 50, 200);

    const where: any = {};
    if (status && VALID_STATUSES.includes(status)) where.status = status;
    if (authorId) where.authorId = authorId;
    if (categoryId) where.categoryId = categoryId;
    if (q && q.trim()) {
      where.OR = [
        { title: { contains: q } },
        { excerpt: { contains: q } },
      ];
    }

    const articles = await db.article.findMany({
      where,
      include: {
        author: { select: { id: true, displayName: true, slug: true, user: { select: { name: true, email: true } } } },
        category: { select: { id: true, name: true, slug: true } },
        tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
        _count: { select: { comments: true, likes: true, bookmarks: true, reports: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ ok: true, data: articles });
  } catch (err) {
    console.error("[admin articles GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
