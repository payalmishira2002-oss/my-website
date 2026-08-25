import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { getDashboardStats } from "@/lib/queries";

export async function GET() {
  try {
    const user = await requireRoleApi("ADMIN");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
    }

    const baseStats = await getDashboardStats("ADMIN");

    // Extra breakdowns: articles per category + recent signups
    const [articlesPerCategory, recentSignups, articlesPerStatus, topAuthors] = await Promise.all([
      db.category.findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          name: true,
          slug: true,
          _count: { select: { articles: true } },
        },
        orderBy: { name: "asc" },
      }),
      db.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          name: true,
          email: true,
          username: true,
          role: true,
          createdAt: true,
        },
      }),
      db.article.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      db.author.findMany({
        where: { status: "ACTIVE" },
        include: {
          _count: { select: { articles: true } },
          articles: {
            where: { status: "PUBLISHED" },
            select: { viewCount: true },
          },
        },
      }),
    ]);

    const topAuthorsRanked = topAuthors
      .map((a) => ({
        id: a.id,
        displayName: a.displayName,
        slug: a.slug,
        articleCount: a._count.articles,
        totalViews: a.articles.reduce((s, x) => s + x.viewCount, 0),
      }))
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, 5);

    return NextResponse.json({
      ok: true,
      data: {
        ...baseStats,
        articlesPerCategory,
        recentSignups,
        articlesPerStatus: articlesPerStatus.map((s) => ({ status: s.status, count: s._count._all })),
        topAuthors: topAuthorsRanked,
      },
    });
  } catch (err) {
    console.error("[admin stats GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
