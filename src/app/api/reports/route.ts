import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";

const VALID_STATUSES = ["OPEN", "REVIEWING", "RESOLVED", "DISMISSED"];

export async function GET(req: Request) {
  try {
    const user = await requireRoleApi("EDITOR");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Editor role required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50", 10) || 50, 200);

    const where: any = {};
    if (status && VALID_STATUSES.includes(status)) {
      where.status = status;
    }

    const reports = await db.report.findMany({
      where,
      include: {
        article: { select: { id: true, title: true, slug: true } },
        reporter: { select: { id: true, name: true, username: true, image: true } },
        handler: { select: { id: true, name: true, username: true, image: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ ok: true, data: reports });
  } catch (err) {
    console.error("[reports GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
