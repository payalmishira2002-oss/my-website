import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { registerSchema, parseInput } from "@/lib/validations";
import { audit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = parseInput(registerSchema, body);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }
    const { name, username, email, password } = parsed.data;

    // Check uniqueness
    const existingEmail = await db.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json({ ok: false, error: "Email is already registered", errors: { email: "Already in use" } }, { status: 409 });
    }
    const existingUsername = await db.user.findUnique({ where: { username } });
    if (existingUsername) {
      return NextResponse.json({ ok: false, error: "Username is taken", errors: { username: "Already in use" } }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await db.user.create({
      data: {
        name,
        username,
        email,
        passwordHash,
        role: "USER",
        status: "ACTIVE",
      },
    });

    // Create empty profile
    await db.profile.create({
      data: { userId: user.id },
    });

    await audit(user.id, "USER_REGISTERED", "USER", user.id, { email });

    return NextResponse.json(
      { ok: true, data: { id: user.id, email: user.email, username: user.username } },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("[auth/register] error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Email or username already exists" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
