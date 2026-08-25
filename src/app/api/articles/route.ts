import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { articleSchema, parseInput } from "@/lib/validations";
import { slugify } from "@/lib/slug";
import { calculateReadingTime } from "@/lib/reading-time";
import { renderMarkdown } from "@/lib/markdown";
import { getAuthorForUser } from "@/lib/queries";
import { audit } from "@/lib/audit";

// Async unique-slug generator (Prisma-backed).
async function uniqueSlugAsync(base: string): Promise<string> {
  const root = slugify(base) || "untitled";
  let candidate = root;
  let i = 2;
  while (true) {
    const ex = await db.article.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!ex) return candidate;
    candidate = `${root}-${i}`;
    i++;
  }
}

async function uniqueTagSlug(base: string): Promise<string> {
  const root = slugify(base) || "tag";
  let candidate = root;
  let i = 2;
  while (true) {
    const ex = await db.tag.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!ex) return candidate;
    candidate = `${root}-${i}`;
    i++;
  }
}

async function uniqueAuthorSlug(base: string): Promise<string> {
  const root = slugify(base) || "author";
  let candidate = root;
  let i = 2;
  while (true) {
    const ex = await db.author.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!ex) return candidate;
    candidate = `${root}-${i}`;
    i++;
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRoleApi("AUTHOR");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required (AUTHOR+)" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = parseInput(articleSchema, body);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }
    const data = parsed.data;

    // Ensure author profile exists; create one if missing (defensive — role is already AUTHOR)
    let author = await getAuthorForUser(user.id);
    if (!author) {
      const finalSlug = await uniqueAuthorSlug(user.name || user.email.split("@")[0] || "author");
      author = await db.author.create({
        data: {
          userId: user.id,
          displayName: user.name || user.email.split("@")[0] || "Author",
          slug: finalSlug,
          status: "ACTIVE",
        },
        include: { user: true },
      });
    }

    // Validate category exists
    const category = await db.category.findUnique({ where: { id: data.categoryId } });
    if (!category) {
      return NextResponse.json({ ok: false, error: "Category not found", errors: { categoryId: "Invalid category" } }, { status: 400 });
    }

    // Generate unique slug
    const baseSlug = data.slug ? slugify(data.slug) : slugify(data.title);
    const slug = await uniqueSlugAsync(baseSlug);

    const contentHtml = renderMarkdown(data.content);
    const readingTime = calculateReadingTime(data.content);

    // Filter empty string fields to null
    const cleanStr = (v?: string) => (v && v.trim() !== "" ? v.trim() : null);

    // Resolve tag ids: accept either existing tag ids or new tag names (create on the fly)
    const tagIds: string[] = [];
    if (Array.isArray(data.tags) && data.tags.length > 0) {
      for (const t of data.tags) {
        if (!t) continue;
        // Try by id first
        const byId = await db.tag.findUnique({ where: { id: t } });
        if (byId) {
          tagIds.push(byId.id);
          continue;
        }
        // Try by slug
        const tagSlug = slugify(t);
        const bySlug = await db.tag.findUnique({ where: { slug: tagSlug } });
        if (bySlug) {
          tagIds.push(bySlug.id);
          continue;
        }
        // Create new tag
        const newTag = await db.tag.create({
          data: { name: t, slug: await uniqueTagSlug(t) },
        });
        tagIds.push(newTag.id);
      }
    }

    const article = await db.article.create({
      data: {
        title: data.title.trim(),
        slug,
        excerpt: cleanStr(data.excerpt),
        content: data.content,
        contentHtml,
        featuredImage: cleanStr(data.featuredImage),
        authorId: author.id,
        categoryId: data.categoryId,
        status: "DRAFT",
        readingTime,
        seoTitle: cleanStr(data.seoTitle),
        seoDescription: cleanStr(data.seoDescription),
        canonicalUrl: cleanStr(data.canonicalUrl),
        takeaways: data.takeaways && data.takeaways.length > 0 ? JSON.stringify(data.takeaways) : null,
        faq: data.faq && data.faq.length > 0 ? JSON.stringify(data.faq) : null,
        sources: data.sources && data.sources.length > 0 ? JSON.stringify(data.sources) : null,
        tags: tagIds.length
          ? { create: tagIds.map((tagId) => ({ tagId })) }
          : undefined,
      },
      include: {
        author: true,
        category: true,
        tags: { include: { tag: true } },
      },
    });

    await audit(user.id, "ARTICLE_CREATED", "ARTICLE", article.id, { title: article.title, slug });

    return NextResponse.json({ ok: true, data: article }, { status: 201 });
  } catch (err: any) {
    console.error("[articles POST] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Slug already exists" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const authorId = searchParams.get("authorId");
    const status = searchParams.get("status");
    const categoryId = searchParams.get("categoryId");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10) || 20, 100);
    const cursor = searchParams.get("cursor");

    const where: any = {};
    if (authorId) where.authorId = authorId;
    if (categoryId) where.categoryId = categoryId;
    if (status) where.status = status;

    const articles = await db.article.findMany({
      where,
      include: {
        author: true,
        category: true,
        tags: { include: { tag: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });

    return NextResponse.json({ ok: true, data: articles });
  } catch (err) {
    console.error("[articles GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
