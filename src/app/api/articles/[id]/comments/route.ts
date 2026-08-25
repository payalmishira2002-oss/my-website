import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuthApi } from "@/lib/session";
import { commentSchema, parseInput } from "@/lib/validations";
import { hasRole } from "@/lib/roles";

// Helper to recursively build nested comment tree.
function buildTree<T extends { id: string; parentId: string | null }>(comments: T[]): (T & { children: T[] })[] {
  const map = new Map<string, T & { children: T[] }>();
  for (const c of comments) map.set(c.id, { ...c, children: [] });
  const roots: (T & { children: T[] })[] = [];
  for (const c of map.values()) {
    if (c.parentId && map.has(c.parentId)) {
      map.get(c.parentId)!.children.push(c);
    } else {
      roots.push(c);
    }
  }
  return roots;
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const article = await db.article.findUnique({
      where: { id: params.id },
      select: { id: true, status: true },
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    // Public: list APPROVED comments only.
    const comments = await db.comment.findMany({
      where: { articleId: params.id, status: "APPROVED" },
      include: {
        user: { select: { id: true, name: true, username: true, image: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    const tree = buildTree(comments);
    return NextResponse.json({ ok: true, data: tree });
  } catch (err) {
    console.error("[comments GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthApi();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }

    const article = await db.article.findUnique({
      where: { id: params.id },
      select: { id: true, status: true, commentCount: true },
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    // Inject articleId from path
    const payload = { ...body, articleId: params.id };
    const parsed = parseInput(commentSchema, payload);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }

    const { content, parentId } = parsed.data;

    // Validate parent if provided
    if (parentId) {
      const parent = await db.comment.findUnique({
        where: { id: parentId },
        select: { id: true, articleId: true, status: true },
      });
      if (!parent || parent.articleId !== params.id) {
        return NextResponse.json({ ok: false, error: "Invalid parent comment", errors: { parentId: "Parent not found" } }, { status: 400 });
      }
      if (parent.status !== "APPROVED") {
        return NextResponse.json({ ok: false, error: "Cannot reply to a non-approved comment" }, { status: 400 });
      }
    }

    // First-time commenters go to PENDING; AUTHOR+ users auto-approved.
    const isFirstTime = await db.comment.count({ where: { userId: user.id, status: "APPROVED" } }) === 0;
    const status = hasRole(user.role, "AUTHOR") ? "APPROVED" : isFirstTime ? "PENDING" : "APPROVED";

    const comment = await db.comment.create({
      data: {
        articleId: params.id,
        userId: user.id,
        parentId: parentId || null,
        content: content.trim(),
        status,
      },
      include: {
        user: { select: { id: true, name: true, username: true, image: true } },
      },
    });

    // Update comment count if approved
    if (status === "APPROVED") {
      await db.article.update({
        where: { id: params.id },
        data: { commentCount: { increment: 1 } },
      });
    }

    // Notify the parent comment's author that someone replied to them.
    if (parentId && status === "APPROVED") {
      const parent = await db.comment.findUnique({
        where: { id: parentId },
        select: { userId: true },
      });
      if (parent && parent.userId !== user.id) {
        // Don't notify yourself for your own reply.
        const article = await db.article.findUnique({
          where: { id: params.id },
          select: { title: true, slug: true, category: { select: { slug: true } } },
        });
        if (article) {
          await db.notification.create({
            data: {
              userId: parent.userId,
              type: "COMMENT_REPLY",
              title: `${comment.user.name || "Someone"} replied to your comment`,
              message: `On "${article.title}"`,
              link: `/${article.category.slug}/${article.slug}#comment-${comment.id}`,
            },
          }).catch(() => {});
        }
      }
    }

    return NextResponse.json({ ok: true, data: comment }, { status: 201 });
  } catch (err) {
    console.error("[comments POST] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
