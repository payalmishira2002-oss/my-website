import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { tagSchema, parseInput } from "@/lib/validations";
import { slugify } from "@/lib/slug";
import { audit } from "@/lib/audit";

const cleanStr = (v?: string) => (v && v.trim() !== "" ? v.trim() : null);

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

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireRoleApi("ADMIN");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
    }

    const tag = await db.tag.findUnique({ where: { id: params.id } });
    if (!tag) {
      return NextResponse.json({ ok: false, error: "Tag not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = parseInput(tagSchema, body);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }
    const data = parsed.data;

    let slug = tag.slug;
    const requestedSlug = data.slug ? slugify(data.slug) : slugify(data.name);
    if (requestedSlug && requestedSlug !== tag.slug) {
      slug = await uniqueTagSlug(requestedSlug, tag.id);
    }

    const updated = await db.tag.update({
      where: { id: params.id },
      data: {
        name: data.name.trim(),
        slug,
        description: cleanStr(data.description),
      },
    });

    await audit(user.id, "TAG_UPDATED", "TAG", tag.id, { name: updated.name });

    return NextResponse.json({ ok: true, data: updated });
  } catch (err: any) {
    console.error("[tag PATCH] error:", err);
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

    const tag = await db.tag.findUnique({
      where: { id: params.id },
      select: { id: true, name: true },
    });
    if (!tag) {
      return NextResponse.json({ ok: false, error: "Tag not found" }, { status: 404 });
    }

    // ArticleTag will be cascade-deleted via the composite FK.
    await db.tag.delete({ where: { id: params.id } });

    await audit(user.id, "TAG_DELETED", "TAG", tag.id, { name: tag.name });

    return NextResponse.json({ ok: true, data: { id: tag.id, deleted: true } });
  } catch (err) {
    console.error("[tag DELETE] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
