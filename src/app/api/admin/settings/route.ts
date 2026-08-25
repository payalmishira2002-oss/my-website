import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRoleApi } from "@/lib/session";
import { siteSettingsSchema, parseInput } from "@/lib/validations";
import { audit } from "@/lib/audit";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const isAdmin = user && user.role === "ADMIN";

    const settings = await db.siteSettings.findUnique({ where: { id: "singleton" } });
    if (!settings) {
      // Defensive: create default singleton if missing
      const created = await db.siteSettings.create({ data: { id: "singleton" } });
      return NextResponse.json({ ok: true, data: created });
    }

    // Non-admins get a sanitized subset (public info only)
    if (!isAdmin) {
      return NextResponse.json({
        ok: true,
        data: {
          siteName: settings.siteName,
          siteDescription: settings.siteDescription,
          logo: settings.logo,
          favicon: settings.favicon,
          defaultSeoTitle: settings.defaultSeoTitle,
          defaultSeoDescription: settings.defaultSeoDescription,
          socialLinks: settings.socialLinks,
          contactEmail: settings.contactEmail,
          footerText: settings.footerText,
          postsPerPage: settings.postsPerPage,
        },
      });
    }

    return NextResponse.json({ ok: true, data: settings });
  } catch (err) {
    console.error("[admin settings GET] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireRoleApi("ADMIN");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = parseInput(siteSettingsSchema, body);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: "Validation failed", errors: parsed.errors }, { status: 400 });
    }
    const data = parsed.data;

    const cleanStr = (v?: string | null) => (v && String(v).trim() !== "" ? String(v).trim() : null);

    // Upsert: ensure singleton exists
    const updated = await db.siteSettings.upsert({
      where: { id: "singleton" },
      update: {
        siteName: data.siteName,
        siteDescription: data.siteDescription,
        logo: cleanStr(data.logo),
        favicon: cleanStr(data.favicon),
        defaultSeoTitle: data.defaultSeoTitle,
        defaultSeoDescription: data.defaultSeoDescription,
        contactEmail: data.contactEmail,
        footerText: data.footerText,
        postsPerPage: data.postsPerPage,
        socialLinks: data.socialLinks && data.socialLinks.trim() !== "" ? data.socialLinks : null,
      },
      create: {
        id: "singleton",
        siteName: data.siteName,
        siteDescription: data.siteDescription,
        logo: cleanStr(data.logo),
        favicon: cleanStr(data.favicon),
        defaultSeoTitle: data.defaultSeoTitle,
        defaultSeoDescription: data.defaultSeoDescription,
        contactEmail: data.contactEmail,
        footerText: data.footerText,
        postsPerPage: data.postsPerPage,
        socialLinks: data.socialLinks && data.socialLinks.trim() !== "" ? data.socialLinks : null,
      },
    });

    await audit(user.id, "SETTINGS_UPDATED", "SITE_SETTINGS", "singleton", {
      siteName: updated.siteName,
    });

    return NextResponse.json({ ok: true, data: updated });
  } catch (err) {
    console.error("[admin settings PATCH] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
