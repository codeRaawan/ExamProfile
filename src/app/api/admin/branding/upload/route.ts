import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { ALLOWED_BRANDING_MIME_TYPES, MAX_BRANDING_FILE_BYTES } from "@/lib/branding";

function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (mime === "image/png") {
    return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mime === "image/svg+xml") {
    const text = buf.toString("utf8");
    if (!/<svg[\s>]/i.test(text)) return false;
    // Reject active scripts or inline event handlers in SVG uploads
    if (/<script[\s>]/i.test(text) || /\bon\w+\s*=/i.test(text) || /javascript:/i.test(text)) {
      return false;
    }
    return true;
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const formData = await req.formData();
    const file = formData.get("file");
    const slugRaw = String(formData.get("slug") ?? "logo").toLowerCase().replace(/[^a-z0-9-_]/g, "");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }
    if (!ALLOWED_BRANDING_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: PNG, JPEG, WEBP, SVG." },
        { status: 400 }
      );
    }
    if (file.size <= 0 || file.size > MAX_BRANDING_FILE_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 1 MB." },
        { status: 400 }
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    if (!hasValidImageMagicBytes(buf, file.type)) {
      return NextResponse.json(
        { error: "File contents failed image signature or SVG safety validation." },
        { status: 400 }
      );
    }

    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/jpeg"
        ? "jpg"
        : file.type === "image/webp"
        ? "webp"
        : "svg";

    const uploadDir = path.join(process.cwd(), "public", "branding", "uploads");
    fs.mkdirSync(uploadDir, { recursive: true });
    const filename = `${slugRaw || "logo"}-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(uploadDir, filename), buf);

    return NextResponse.json({
      assetPath: `/branding/uploads/${filename}`,
      mimeType: file.type,
      bytes: buf.length,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to upload branding asset." }, { status: 500 });
  }
}
