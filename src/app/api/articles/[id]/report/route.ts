import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuthApi } from "@/lib/session";
import { reportSchema, parseInput } from "@/lib/validations";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthApi();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }

    const article = await db.article.findUnique({
      where: { id: params.id },
      select: { id: true },
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const payload = { ...body, articleId: params.id };
    const parsed = parseInput(reportSchema, payload);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }

    const { reason, description } = parsed.data;

    const report = await db.report.create({
      data: {
        articleId: params.id,
        reportedBy: user.id,
        reason,
        description: description?.trim() || null,
        status: "OPEN",
      },
    });

    return NextResponse.json({ ok: true, data: report }, { status: 201 });
  } catch (err) {
    console.error("[report POST] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
