import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { audit } from "@/lib/audit";

const updateReportSchema = z.object({
  status: z.enum(["OPEN", "REVIEWING", "RESOLVED", "DISMISSED"]),
  handledBy: z.string().optional(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireRoleApi("EDITOR");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Editor role required" }, { status: 403 });
    }

    const report = await db.report.findUnique({
      where: { id: params.id },
      select: { id: true, status: true, articleId: true },
    });
    if (!report) {
      return NextResponse.json({ ok: false, error: "Report not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = updateReportSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "_";
        if (!errors[key]) errors[key] = issue.message;
      }
      return NextResponse.json({ ok: false, error: "Validation failed", errors }, { status: 400 });
    }

    const updated = await db.report.update({
      where: { id: params.id },
      data: {
        status: parsed.data.status,
        handledBy: parsed.data.handledBy || user.id,
      },
      include: {
        article: { select: { id: true, title: true, slug: true } },
        reporter: { select: { id: true, name: true, username: true, image: true } },
        handler: { select: { id: true, name: true, username: true, image: true } },
      },
    });

    await audit(user.id, `REPORT_${parsed.data.status}`, "REPORT", report.id, { articleId: report.articleId });

    return NextResponse.json({ ok: true, data: updated });
  } catch (err) {
    console.error("[report PATCH] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
