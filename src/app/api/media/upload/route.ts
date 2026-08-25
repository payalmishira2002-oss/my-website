import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { saveUpload, UploadError } from "@/lib/upload";
import { audit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const user = await requireRoleApi("AUTHOR");
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required (AUTHOR+)" }, { status: 401 });
    }

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json({ ok: false, error: "Expected multipart/form-data" }, { status: 400 });
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Missing 'file' field", errors: { file: "No file uploaded" } }, { status: 400 });
    }

    let saved;
    try {
      saved = await saveUpload(file, user.id);
    } catch (e) {
      if (e instanceof UploadError) {
        return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
      }
      throw e;
    }

    const altText = (formData.get("altText") as string | null)?.trim() || null;
    const caption = (formData.get("caption") as string | null)?.trim() || null;

    const media = await db.media.create({
      data: {
        uploadedBy: user.id,
        fileUrl: saved.fileUrl,
        fileName: saved.fileName,
        fileType: saved.fileType,
        fileSize: saved.fileSize,
        altText,
        caption,
      },
    });

    await audit(user.id, "MEDIA_UPLOADED", "MEDIA", media.id, { fileUrl: media.fileUrl, fileType: media.fileType });

    return NextResponse.json({ ok: true, data: { url: media.fileUrl, media } }, { status: 201 });
  } catch (err) {
    console.error("[media upload] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
