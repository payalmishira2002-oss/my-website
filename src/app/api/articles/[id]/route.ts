import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireAuthApi, requireRoleApi } from "@/lib/session";
import { articleSchema, parseInput } from "@/lib/validations";
import { slugify } from "@/lib/slug";
import { calculateReadingTime } from "@/lib/reading-time";
import { renderMarkdown } from "@/lib/markdown";
import { hasRole } from "@/lib/roles";
import { audit } from "@/lib/audit";

async function uniqueSlugAsync(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "untitled";
  let candidate = root;
  let i = 2;
  while (true) {
    const ex = await db.article.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!ex || ex.id === excludeId) return candidate;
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

const ARTICLE_INCLUDE = {
  author: true,
  category: true,
  tags: { include: { tag: true } },
} as const;

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const article = await db.article.findUnique({
      where: { id: params.id },
      include: ARTICLE_INCLUDE,
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    const user = await getCurrentUser();
    const isOwner = user && article.author.userId === user.id;
    const isEditor = user && hasRole(user.role, "EDITOR");

    // Non-published articles visible only to owner or editor+
    if (article.status !== "PUBLISHED" && !isOwner && !isEditor) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, data: article });
  } catch (err) {
    console.error("[article GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthApi();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }

    const article = await db.article.findUnique({
      where: { id: params.id },
      include: { author: true, tags: true },
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    const isOwner = article.author.userId === user.id;
    const isEditor = hasRole(user.role, "EDITOR");

    // Authorization: owner can edit only if DRAFT or REJECTED; editor+ otherwise
    if (!isOwner && !isEditor) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }
    if (isOwner && !isEditor && !["DRAFT", "REJECTED"].includes(article.status)) {
      return NextResponse.json({ ok: false, error: "Only DRAFT or REJECTED articles can be edited by author" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = parseInput(articleSchema, body);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }
    const data = parsed.data;

    // Validate category
    const category = await db.category.findUnique({ where: { id: data.categoryId } });
    if (!category) {
      return NextResponse.json({ ok: false, error: "Category not found", errors: { categoryId: "Invalid category" } }, { status: 400 });
    }

    // Slug: only update if explicitly provided AND different
    let newSlug = article.slug;
    const requestedSlug = data.slug ? slugify(data.slug) : slugify(data.title);
    if (requestedSlug && requestedSlug !== article.slug) {
      newSlug = await uniqueSlugAsync(requestedSlug, article.id);
    }

    const contentChanged = data.content !== article.content;
    const contentHtml = contentChanged ? renderMarkdown(data.content) : article.contentHtml;
    const readingTime = contentChanged ? calculateReadingTime(data.content) : article.readingTime;

    const cleanStr = (v?: string) => (v && v.trim() !== "" ? v.trim() : null);

    // Tags: replace (delete all + create new). Resolve ids same as in create.
    const tagIds: string[] = [];
    if (Array.isArray(data.tags)) {
      for (const t of data.tags) {
        if (!t) continue;
        const byId = await db.tag.findUnique({ where: { id: t } });
        if (byId) {
          tagIds.push(byId.id);
          continue;
        }
        const tagSlug = slugify(t);
        const bySlug = await db.tag.findUnique({ where: { slug: tagSlug } });
        if (bySlug) {
          tagIds.push(bySlug.id);
          continue;
        }
        const newTag = await db.tag.create({
          data: { name: t, slug: await uniqueTagSlug(t) },
        });
        tagIds.push(newTag.id);
      }
    }

    const updated = await db.$transaction(async (tx) => {
      // Replace tags
      await tx.articleTag.deleteMany({ where: { articleId: article.id } });
      if (tagIds.length > 0) {
        await tx.articleTag.createMany({
          data: tagIds.map((tagId) => ({ articleId: article.id, tagId })),
        });
      }

      return tx.article.update({
        where: { id: article.id },
        data: {
          title: data.title.trim(),
          slug: newSlug,
          excerpt: cleanStr(data.excerpt),
          content: data.content,
          contentHtml,
          featuredImage: cleanStr(data.featuredImage),
          categoryId: data.categoryId,
          readingTime,
          seoTitle: cleanStr(data.seoTitle),
          seoDescription: cleanStr(data.seoDescription),
          canonicalUrl: cleanStr(data.canonicalUrl),
          takeaways: data.takeaways && data.takeaways.length > 0 ? JSON.stringify(data.takeaways) : null,
          faq: data.faq && data.faq.length > 0 ? JSON.stringify(data.faq) : null,
          sources: data.sources && data.sources.length > 0 ? JSON.stringify(data.sources) : null,
        },
        include: ARTICLE_INCLUDE,
      });
    });

    await audit(user.id, "ARTICLE_UPDATED", "ARTICLE", article.id, { title: updated.title });

    return NextResponse.json({ ok: true, data: updated });
  } catch (err: any) {
    console.error("[article PATCH] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Slug already exists" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthApi();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }

    const article = await db.article.findUnique({
      where: { id: params.id },
      include: { author: true },
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    const isOwner = article.author.userId === user.id;
    const isAdmin = hasRole(user.role, "ADMIN");

    // Owner can delete only if DRAFT; admin always
    if (!isAdmin) {
      if (!isOwner) {
        return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      }
      if (article.status !== "DRAFT") {
        return NextResponse.json({ ok: false, error: "Only DRAFT articles can be deleted by author. Contact an admin." }, { status: 403 });
      }
    }

    await db.article.delete({ where: { id: article.id } });

    await audit(user.id, "ARTICLE_DELETED", "ARTICLE", article.id, { title: article.title });

    return NextResponse.json({ ok: true, data: { id: article.id, deleted: true } });
  } catch (err) {
    console.error("[article DELETE] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
