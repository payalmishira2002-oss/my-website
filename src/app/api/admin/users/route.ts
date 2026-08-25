import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";

const VALID_ROLES = ["USER", "AUTHOR", "EDITOR", "ADMIN"];
const VALID_STATUSES = ["ACTIVE", "SUSPENDED", "BANNED"];

export async function GET(req: Request) {
  try {
    const user = await requireRoleApi("ADMIN");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role");
    const status = searchParams.get("status");
    const q = searchParams.get("q");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50", 10) || 50, 200);

    const where: any = {};
    if (role && VALID_ROLES.includes(role)) where.role = role;
    if (status && VALID_STATUSES.includes(status)) where.status = status;
    if (q && q.trim()) {
      where.OR = [
        { name: { contains: q } },
        { email: { contains: q } },
        { username: { contains: q } },
      ];
    }

    const users = await db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        status: true,
        image: true,
        bio: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            comments: true,
            bookmarks: true,
            auditLogs: true,
            media: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ ok: true, data: users });
  } catch (err) {
    console.error("[admin users GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
