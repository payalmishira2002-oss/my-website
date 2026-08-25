import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { audit } from "@/lib/audit";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireRoleApi("EDITOR");
    if (!user) return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });

    const { isFeatured, isTrending, isEditorPick } = await req.json();
    const data: any = {};
    if (typeof isFeatured === "boolean") data.isFeatured = isFeatured;
    if (typeof isTrending === "boolean") data.isTrending = isTrending;
    if (typeof isEditorPick === "boolean") data.isEditorPick = isEditorPick;

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ ok: false, error: "No flags provided" }, { status: 400 });
    }

    const article = await db.article.update({ where: { id: params.id }, data });
    await audit(user.id, "ARTICLE_FLAGS_UPDATED", "ARTICLE", params.id, data);
    return NextResponse.json({ ok: true, data: article });
  } catch (e) {
    console.error("flags update error:", e);
    return NextResponse.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
