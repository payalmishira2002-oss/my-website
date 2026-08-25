import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuthApi } from "@/lib/session";

// POST /api/articles/[id]/view — record that the current user viewed this article.
// Deduplicated via the @@unique([userId, articleId]) constraint — if the user has
// already viewed it, we just bump the viewedAt timestamp.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuthApi();
    if (!user) return NextResponse.json({ ok: true, data: { tracked: false } });

    // Upsert: create if not exists, otherwise update viewedAt
    await db.viewEvent.upsert({
      where: { userId_articleId: { userId: user.id, articleId: id } },
      create: { userId: user.id, articleId: id },
      update: { viewedAt: new Date() },
    });

    return NextResponse.json({ ok: true, data: { tracked: true } });
  } catch (e) {
    console.error("[view POST] error:", e);
    return NextResponse.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
