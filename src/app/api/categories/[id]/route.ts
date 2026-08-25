import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { categorySchema, parseInput } from "@/lib/validations";
import { slugify } from "@/lib/slug";
import { audit } from "@/lib/audit";

const cleanStr = (v?: string) => (v && v.trim() !== "" ? v.trim() : null);

async function uniqueCategorySlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "category";
  let candidate = root;
  let i = 2;
  while (true) {
    const ex = await db.category.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!ex || ex.id === excludeId) return candidate;
    candidate = `${root}-${i}`;
    i++;
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireRoleApi("ADMIN");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
    }

    const category = await db.category.findUnique({ where: { id: params.id } });
    if (!category) {
      return NextResponse.json({ ok: false, error: "Category not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = parseInput(categorySchema, body);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }
    const data = parsed.data;

    // Validate parent if provided
    if (data.parentId) {
      if (data.parentId === params.id) {
        return NextResponse.json({ ok: false, error: "A category cannot be its own parent", errors: { parentId: "Invalid parent" } }, { status: 400 });
      }
      const parent = await db.category.findUnique({ where: { id: data.parentId } });
      if (!parent) {
        return NextResponse.json({ ok: false, error: "Parent category not found", errors: { parentId: "Invalid parent" } }, { status: 400 });
      }
    }

    // Generate new slug if name changed and slug not provided
    let slug = category.slug;
    const requestedSlug = data.slug ? slugify(data.slug) : slugify(data.name);
    if (requestedSlug && requestedSlug !== category.slug) {
      slug = await uniqueCategorySlug(requestedSlug, category.id);
    }

    const updated = await db.category.update({
      where: { id: params.id },
      data: {
        name: data.name.trim(),
        slug,
        description: cleanStr(data.description),
        parentId: data.parentId || null,
        image: cleanStr(data.image),
        sortOrder: data.sortOrder,
        status: data.status,
        seoTitle: cleanStr(data.seoTitle),
        seoDescription: cleanStr(data.seoDescription),
      },
    });

    await audit(user.id, "CATEGORY_UPDATED", "CATEGORY", category.id, { name: updated.name });

    return NextResponse.json({ ok: true, data: updated });
  } catch (err: any) {
    console.error("[category PATCH] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Slug already exists" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireRoleApi("ADMIN");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
    }

    const category = await db.category.findUnique({
      where: { id: params.id },
      select: { id: true, name: true },
    });
    if (!category) {
      return NextResponse.json({ ok: false, error: "Category not found" }, { status: 404 });
    }

    // Prevent deletion if has articles
    const articleCount = await db.article.count({ where: { categoryId: params.id } });
    if (articleCount > 0) {
      return NextResponse.json(
        { ok: false, error: `Cannot delete category with ${articleCount} article(s). Reassign articles first.` },
        { status: 400 }
      );
    }

    // Prevent deletion if has children
    const childCount = await db.category.count({ where: { parentId: params.id } });
    if (childCount > 0) {
      return NextResponse.json(
        { ok: false, error: `Cannot delete category with ${childCount} sub-categories. Reassign or delete them first.` },
        { status: 400 }
      );
    }

    await db.category.delete({ where: { id: params.id } });

    await audit(user.id, "CATEGORY_DELETED", "CATEGORY", category.id, { name: category.name });

    return NextResponse.json({ ok: true, data: { id: category.id, deleted: true } });
  } catch (err) {
    console.error("[category DELETE] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
