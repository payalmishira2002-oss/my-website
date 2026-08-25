import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRoleApi } from "@/lib/session";
import { categorySchema, parseInput } from "@/lib/validations";
import { slugify } from "@/lib/slug";
import { audit } from "@/lib/audit";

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

const cleanStr = (v?: string) => (v && v.trim() !== "" ? v.trim() : null);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const all = searchParams.get("all") === "true";

    const user = await getCurrentUser();
    const isAdmin = user && user.role === "ADMIN";

    const where: any = {};
    if (!all || !isAdmin) {
      where.status = "ACTIVE";
    }

    const categories = await db.category.findMany({
      where,
      orderBy: { sortOrder: "asc" },
      include: {
        children: {
          where: !all || !isAdmin ? { status: "ACTIVE" } : undefined,
          orderBy: { sortOrder: "asc" },
        },
        _count: { select: { articles: true } },
      },
    });

    return NextResponse.json({ ok: true, data: categories });
  } catch (err) {
    console.error("[categories GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRoleApi("ADMIN");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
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
      const parent = await db.category.findUnique({ where: { id: data.parentId } });
      if (!parent) {
        return NextResponse.json({ ok: false, error: "Parent category not found", errors: { parentId: "Invalid parent" } }, { status: 400 });
      }
    }

    const slug = await uniqueCategorySlug(data.slug || data.name);

    const category = await db.category.create({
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

    await audit(user.id, "CATEGORY_CREATED", "CATEGORY", category.id, { name: category.name, slug });

    return NextResponse.json({ ok: true, data: category }, { status: 201 });
  } catch (err: any) {
    console.error("[categories POST] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Slug already exists" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
