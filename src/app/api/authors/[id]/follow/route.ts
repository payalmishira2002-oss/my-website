import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuthApi } from "@/lib/session";

// POST /api/authors/[id]/follow — toggle follow status for the current user.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuthApi();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const author = await db.author.findUnique({ where: { id } });
    if (!author) return NextResponse.json({ ok: false, error: "Author not found" }, { status: 404 });

    // Can't follow yourself
    if (author.userId === user.id) {
      return NextResponse.json({ ok: false, error: "You cannot follow yourself" }, { status: 400 });
    }

    const existing = await db.follow.findUnique({
      where: { followerId_authorId: { followerId: user.id, authorId: author.id } },
    });

    if (existing) {
      // Unfollow
      await db.follow.delete({ where: { id: existing.id } });
      const followerCount = await db.follow.count({ where: { authorId: author.id } });
      return NextResponse.json({ ok: true, data: { following: false, followerCount } });
    } else {
      // Follow
      await db.follow.create({ data: { followerId: user.id, authorId: author.id } });
      const followerCount = await db.follow.count({ where: { authorId: author.id } });
      // Notify the author
      await db.notification.create({
        data: {
          userId: author.userId,
          type: "NEW_FOLLOWER",
          title: `${user.name || "Someone"} started following you`,
          message: `You have a new follower.`,
          link: `/author/${author.slug}`,
        },
      }).catch(() => {});
      return NextResponse.json({ ok: true, data: { following: true, followerCount } });
    }
  } catch (e) {
    console.error("[follow POST] error:", e);
    return NextResponse.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

// GET /api/authors/[id]/follow — check if current user follows this author.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuthApi();
    if (!user) return NextResponse.json({ ok: true, data: { following: false, followerCount: 0 } });

    const existing = await db.follow.findUnique({
      where: { followerId_authorId: { followerId: user.id, authorId: id } },
    });
    const followerCount = await db.follow.count({ where: { authorId: id } });
    return NextResponse.json({ ok: true, data: { following: !!existing, followerCount } });
  } catch (e) {
    console.error("[follow GET] error:", e);
    return NextResponse.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
