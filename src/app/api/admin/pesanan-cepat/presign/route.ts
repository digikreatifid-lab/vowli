import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";
import { MEDIA_LIMITS } from "@/lib/constants";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { buildInvitationMediaKey, createR2PresignedPutUrl, isR2Configured } from "@/lib/r2";

const schema = z.object({
  invitation_id: z.string().uuid(),
  slot: z.enum(["cover", "quote", "bride", "groom", "love_story", "gallery", "closing"]),
  content_type: z.enum(["image/webp", "image/jpeg", "image/png"]),
  byte_size: z.number().int().positive().max(MEDIA_LIMITS.MAX_IMAGE_UPLOAD_BYTES),
});

/** Izin unggah foto untuk undangan milik customer mana pun (khusus admin). */
export async function POST(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.ok) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
      { status: admin.reason === "unauthenticated" ? 401 : 403 },
    );
  }
  if (!isR2Configured()) {
    return NextResponse.json(
      { error: { code: "STORAGE_NOT_CONFIGURED", message: "Cloudflare R2 belum aktif." } },
      { status: 503 },
    );
  }
  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Permintaan unggah tidak valid." } },
      { status: 400 },
    );
  }
  const req = parsed.data;
  const { data: inv } = await admin.adminClient
    .from("invitations")
    .select("id")
    .eq("id", req.invitation_id)
    .maybeSingle();
  if (!inv) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }
  const ext = req.content_type === "image/png" ? "png" : req.content_type === "image/jpeg" ? "jpg" : "webp";
  const key = buildInvitationMediaKey({ invitationId: inv.id, slot: req.slot, extension: ext });
  const signed = await createR2PresignedPutUrl({
    key,
    contentType: req.content_type,
    byteSize: req.byte_size,
  });
  return NextResponse.json(signed, { status: 200 });
}
