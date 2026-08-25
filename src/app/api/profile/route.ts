import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuthApi } from "@/lib/session";
import { parseInput, profileSchema, authorProfileSchema } from "@/lib/validations";
import { slugify } from "@/lib/slug";

export async function PATCH(req: Request) {
  try {
    const user = await requireAuthApi();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { author: authorData, ...userData } = body;

    const result = parseInput(profileSchema, {
      name: userData.name,
      bio: userData.bio,
      website: userData.website,
      username: userData.username,
      image: userData.image,
    });
    if (!result.ok) return NextResponse.json({ ok: false, error: "Validation failed", errors: result.errors }, { status: 400 });

    // Check username uniqueness if changed
    if (result.data.username && result.data.username !== user.role) {
      const existing = await db.user.findFirst({
        where: { username: result.data.username, NOT: { id: user.id } },
      });
      if (existing) {
        return NextResponse.json({ ok: false, error: "Username already taken", errors: { username: "Already taken" } }, { status: 409 });
      }
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        name: result.data.name || null,
        bio: result.data.bio || null,
        website: result.data.website || null,
        username: result.data.username,
        image: result.data.image || null,
      },
    });

    // Update author profile if provided
    if (authorData) {
      const authorResult = parseInput(authorProfileSchema, authorData);
      if (!authorResult.ok) return NextResponse.json({ ok: false, error: "Validation failed", errors: authorResult.errors }, { status: 400 });
      const existingAuthor = await db.author.findUnique({ where: { userId: user.id } });
      if (existingAuthor) {
        await db.author.update({
          where: { userId: user.id },
          data: {
            displayName: authorResult.data.displayName,
            bio: authorResult.data.bio || null,
            expertise: authorResult.data.expertise || null,
            profileImage: authorResult.data.profileImage || null,
          },
        });
      } else {
        // Create author profile if user is AUTHOR+
        const freshUser = await db.user.findUnique({ where: { id: user.id } });
        if (freshUser && ["AUTHOR", "EDITOR", "ADMIN"].includes(freshUser.role)) {
          const baseSlug = slugify(authorResult.data.displayName) || freshUser.username || freshUser.email.split("@")[0];
          let slug = baseSlug;
          let i = 2;
          while (await db.author.findUnique({ where: { slug } })) {
            slug = `${baseSlug}-${i++}`;
          }
          await db.author.create({
            data: {
              userId: user.id,
              displayName: authorResult.data.displayName,
              slug,
              bio: authorResult.data.bio || null,
              expertise: authorResult.data.expertise || null,
              profileImage: authorResult.data.profileImage || null,
              status: "ACTIVE",
            },
          });
        }
      }
    }

    return NextResponse.json({ ok: true, data: { updated: true } });
  } catch (e) {
    console.error("profile update error:", e);
    return NextResponse.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
