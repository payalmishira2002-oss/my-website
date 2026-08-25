import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { tagSchema, parseInput } from "@/lib/validations";
import { slugify } from "@/lib/slug";
import { audit } from "@/lib/audit";

async function uniqueTagSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "tag";
  let candidate = root;
  let i = 2;
  while (true) {
    const ex = await db.tag.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!ex || ex.id === excludeId) return candidate;
    candidate = `${root}-${i}`;
    i++;
  }
}

const cleanStr = (v?: string) => (v && v.trim() !== "" ? v.trim() : null);

export async function GET(_req: Request) {
  try {
    const tags = await db.tag.findMany({
      include: {
        _count: { select: { articles: true } },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ ok: true, data: tags });
  } catch (err) {
    console.error("[tags GET] error:", err);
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

    const parsed = parseInput(tagSchema, body);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }
    const data = parsed.data;

    const slug = await uniqueTagSlug(data.slug || data.name);

    const tag = await db.tag.create({
      data: {
        name: data.name.trim(),
        slug,
        description: cleanStr(data.description),
      },
    });

    await audit(user.id, "TAG_CREATED", "TAG", tag.id, { name: tag.name });

    return NextResponse.json({ ok: true, data: tag }, { status: 201 });
  } catch (err: any) {
    console.error("[tags POST] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Slug already exists" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
