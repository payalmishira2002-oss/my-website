import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";

export async function GET(req: Request) {
  try {
    const user = await requireRoleApi("EDITOR");
    if (!user) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "PENDING";

    const where: any = {};
    if (status !== "ALL") where.status = status;

    const comments = await db.comment.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
        article: { select: { id: true, title: true, slug: true, category: { select: { slug: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const counts = await db.comment.groupBy({
      by: ["status"],
      _count: true,
    });
    const countMap: Record<string, number> = {};
    counts.forEach((c) => (countMap[c.status] = c._count));

    return NextResponse.json({ ok: true, data: { comments, counts: countMap } });
  } catch (e) {
    console.error("admin comments GET error:", e);
    return NextResponse.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
