import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAgentKey } from "@/lib/agent/auth";
import { MEDIA_LIMITS } from "@/lib/constants";
import { buildInvitationMediaKey, isR2Configured, putR2Object } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { parseInvitationContent } from "@/lib/validators";

const slotSchema = z.enum(["cover", "quote", "bride", "groom", "love_story", "gallery", "qris", "closing"]);
const TYPES: Record<string, "webp" | "jpg" | "png"> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/**
 * Agent Karyawan: unggah satu foto (body mentah, Content-Type gambar, maks 2 MB)
 * ke R2 untuk slot tertentu (?slot=cover). Mengembalikan URL publik; pasang lewat PATCH content_patch.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyAgentKey(request)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kunci agent salah." } }, { status: 403 });
  }
  if (!isR2Configured()) {
    return NextResponse.json({ error: { code: "STORAGE_NOT_CONFIGURED", message: "R2 belum dikonfigurasi." } }, { status: 503 });
  }
  const { id } = await context.params;
  const slot = slotSchema.safeParse(new URL(request.url).searchParams.get("slot"));
  const contentType = (request.headers.get("content-type") ?? "").split(";")[0]?.trim() ?? "";
  const ext = TYPES[contentType];
  if (!slot.success || !ext) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "slot atau Content-Type gambar tidak valid." } }, { status: 400 });
  }
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MEDIA_LIMITS.MAX_IMAGE_UPLOAD_BYTES) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Ukuran foto harus 1 byte sampai 2 MB." } }, { status: 400 });
  }

  const db = createSupabaseAdminClient();
  const { data: inv } = await db.from("invitations").select("id, content_json").eq("id", id).maybeSingle();
  if (!inv) {
    return NextResponse.json({ error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } }, { status: 404 });
  }
  if (slot.data === "gallery" && parseInvitationContent(inv.content_json).gallery.photos.length >= MEDIA_LIMITS.MAX_GALLERY_PHOTOS) {
    return NextResponse.json({ error: { code: "GALLERY_LIMIT_EXCEEDED", message: "Galeri sudah 15 foto." } }, { status: 422 });
  }

  const key = buildInvitationMediaKey({ invitationId: id, slot: slot.data, extension: ext });
  const url = await putR2Object({ key, contentType, body: bytes });
  return NextResponse.json({ url, key }, { status: 201 });
}
