import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { slugify } from "@/lib/slug";
import { audit, notify } from "@/lib/audit";

const VALID_ROLES = ["USER", "AUTHOR", "EDITOR", "ADMIN"];
const VALID_STATUSES = ["ACTIVE", "SUSPENDED", "BANNED"];

const updateUserSchema = z.object({
  role: z.enum(["USER", "AUTHOR", "EDITOR", "ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "BANNED"]).optional(),
  name: z.string().min(2).max(80).optional(),
  username: z.string().min(3).max(30).optional(),
  email: z.string().email().optional(),
});

async function uniqueAuthorSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "author";
  let candidate = root;
  let i = 2;
  while (true) {
    const ex = await db.author.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!ex || ex.id === excludeId) return candidate;
    candidate = `${root}-${i}`;
    i++;
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const adminUser = await requireRoleApi("ADMIN");
    if (!adminUser) {
      return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
    }

    const target = await db.user.findUnique({
      where: { id: params.id },
      include: { author: true },
    });
    if (!target) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "_";
        if (!errors[key]) errors[key] = issue.message;
      }
      return NextResponse.json({ ok: false, error: "Validation failed", errors }, { status: 400 });
    }
    const data = parsed.data;

    const update: any = {};
    if (data.role && VALID_ROLES.includes(data.role) && data.role !== target.role) {
      update.role = data.role;
    }
    if (data.status && VALID_STATUSES.includes(data.status) && data.status !== target.status) {
      update.status = data.status;
    }
    if (data.name) update.name = data.name.trim();
    if (data.username && data.username !== target.username) {
      const ex = await db.user.findUnique({ where: { username: data.username } });
      if (ex && ex.id !== target.id) {
        return NextResponse.json({ ok: false, error: "Username already taken", errors: { username: "Already in use" } }, { status: 409 });
      }
      update.username = data.username;
    }
    if (data.email && data.email !== target.email) {
      const ex = await db.user.findUnique({ where: { email: data.email } });
      if (ex && ex.id !== target.id) {
        return NextResponse.json({ ok: false, error: "Email already in use", errors: { email: "Already in use" } }, { status: 409 });
      }
      update.email = data.email;
    }

    // If promoting to AUTHOR, ensure Author profile exists.
    let promotedToAuthor = false;
    if (update.role === "AUTHOR" && !target.author) {
      const authorSlug = await uniqueAuthorSlug(update.name || target.name || target.username || target.email.split("@")[0] || "author");
      await db.author.create({
        data: {
          userId: target.id,
          displayName: update.name || target.name || target.username || target.email.split("@")[0] || "Author",
          slug: authorSlug,
          status: "ACTIVE",
        },
      });
      promotedToAuthor = true;
    }

    const updated = await db.user.update({
      where: { id: params.id },
      data: update,
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        status: true,
        image: true,
        updatedAt: true,
      },
    });

    // Audit
    const actions: string[] = [];
    if (update.role) actions.push(`ROLE_${update.role}`);
    if (update.status) actions.push(`STATUS_${update.status}`);
    for (const action of actions) {
      await audit(adminUser.id, `USER_${action}`, "USER", target.id, { from: { role: target.role, status: target.status } });
    }

    // Notify the target user of role/status changes
    if (update.role) {
      await notify(
        target.id,
        "ROLE_UPDATED",
        "Your role has changed",
        `Your account role is now ${update.role}.`,
        "/dashboard"
      );
    }
    if (update.status && update.status !== "ACTIVE") {
      await notify(
        target.id,
        "STATUS_UPDATED",
        "Account status updated",
        `Your account status is now ${update.status}.`,
        "/dashboard"
      );
    }

    return NextResponse.json({ ok: true, data: { ...updated, promotedToAuthor } });
  } catch (err: any) {
    console.error("[admin user PATCH] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Unique constraint violation" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
