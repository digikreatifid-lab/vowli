import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { MEDIA_LIMITS } from "@/lib/constants";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { createR2PresignedPutUrl, isR2Configured } from "@/lib/r2";

const schema = z.object({
  content_type: z.enum(["image/webp", "image/jpeg", "image/png"]),
  byte_size: z.number().int().positive().max(MEDIA_LIMITS.MAX_IMAGE_UPLOAD_BYTES),
});

/** Izin unggah gambar artikel (sampul atau gambar di dalam isi). Khusus admin. */
export async function POST(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
      { status: admin.reason === "unauthenticated" ? 401 : 403 },
    );
  }
  if (!isR2Configured()) {
    return NextResponse.json({ error: { code: "STORAGE_NOT_CONFIGURED", message: "Cloudflare R2 belum aktif." } }, { status: 503 });
  }
  const parsed = schema.safeParse(await readJsonBody(request).catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Permintaan unggah tidak valid." } }, { status: 400 });
  }
  const ext = parsed.data.content_type === "image/png" ? "png" : parsed.data.content_type === "image/jpeg" ? "jpg" : "webp";
  const key = `blog/${crypto.randomUUID()}.${ext}`;
  const signed = await createR2PresignedPutUrl({ key, contentType: parsed.data.content_type, byteSize: parsed.data.byte_size });
  return NextResponse.json(signed, { status: 200 });
}
