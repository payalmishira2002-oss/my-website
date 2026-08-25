import { NextResponse } from "next/server";
import { searchArticles, searchAuthors } from "@/lib/queries";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    const type = searchParams.get("type") || "articles"; // articles | authors
    const page = Math.max(parseInt(searchParams.get("page") || "1", 10) || 1, 1);
    const limit = Math.min(parseInt(searchParams.get("limit") || "12", 10) || 12, 50);
    const categoryId = searchParams.get("categoryId") || undefined;
    const sort = (searchParams.get("sort") as "newest" | "oldest" | "popular" | "relevance" | null) || "newest";
    const maxReadingTimeParam = searchParams.get("maxReadingTime");
    const maxReadingTime = maxReadingTimeParam ? parseInt(maxReadingTimeParam, 10) || undefined : undefined;

    const trimmed = q.trim();
    if (!trimmed) {
      return NextResponse.json({
        ok: true,
        data: { results: [], total: 0, page, limit, type },
      });
    }

    if (type === "authors") {
      const results = await searchAuthors(trimmed);
      return NextResponse.json({
        ok: true,
        data: { results, total: results.length, page, limit, type },
      });
    }

    // Default: articles
    const skip = (page - 1) * limit;
    const { results, total } = await searchArticles(trimmed, { take: limit, skip, categoryId, sort, maxReadingTime });
    return NextResponse.json({
      ok: true,
      data: {
        results,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        type,
      },
    });
  } catch (err) {
    console.error("[search GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
