import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export class UploadError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function saveUpload(file: File, uploadedBy: string) {
  if (!ALLOWED_MIME.includes(file.type)) {
    throw new UploadError("File type not allowed. Use JPEG, PNG, WebP, GIF or SVG.");
  }
  if (file.size > MAX_SIZE) {
    throw new UploadError("File too large. Maximum 5MB.");
  }
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const safeExt = ["jpg", "jpeg", "png", "webp", "gif", "svg"].includes(ext) ? ext : "bin";
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const fname = `${randomUUID()}.${safeExt}`;
  const fpath = path.join(dir, fname);
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(fpath, buf);
  return {
    fileUrl: `/uploads/${fname}`,
    fileName: file.name,
    fileType: file.type,
    fileSize: file.size,
  };
}
