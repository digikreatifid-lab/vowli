import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { MEDIA_LIMITS } from "@/lib/constants";
import {
  buildInvitationMediaKey,
  buildResellerLogoKey,
  createR2PresignedPutUrl,
  isR2Configured,
} from "@/lib/r2";
import { hitRateLimits } from "@/lib/http/rateLimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { parseInvitationContent, presignUploadRequestSchema } from "@/lib/validators";

const UPLOAD_LIMITS = {
  per10Min: 60,
  perDay: 200,
} as const;

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !isR2Configured()) {
    return NextResponse.json(
      {
        error: {
          code: "STORAGE_NOT_CONFIGURED",
          message:
            "Konfigurasi Supabase atau Cloudflare R2 belum aktif pada environment server.",
        },
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Payload JSON tidak valid." } },
      { status: 400 },
    );
  }

  const parsed = presignUploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Permintaan unggah tidak valid.";
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: firstIssue } },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }

  // Batas jumlah unggahan per akun (biaya penyimpanan R2). Satu undangan penuh
  // butuh kira-kira 25 foto; batas harian memberi ruang untuk beberapa undangan + ganti foto.
  const limit = await hitRateLimits([
    { key: `upload:u:${user.id}:10m`, max: UPLOAD_LIMITS.per10Min, windowSeconds: 600 },
    { key: `upload:u:${user.id}:1d`, max: UPLOAD_LIMITS.perDay, windowSeconds: 86_400 },
  ]);
  if (!limit.ok) {
    return NextResponse.json(
      {
        error: {
          code: "UPLOAD_RATE_LIMITED",
          message:
            limit.retryAfterSeconds >= 86_400
              ? "Batas unggah file hari ini sudah tercapai. Coba lagi besok."
              : "Terlalu banyak unggahan dalam waktu singkat. Tunggu 10 menit lalu coba lagi.",
        },
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const req = parsed.data;

  if (req.kind === "reseller_logo") {
    const ext =
      req.content_type === "image/png"
        ? "png"
        : req.content_type === "image/jpeg"
          ? "jpg"
          : "webp";
    const key = buildResellerLogoKey({ userId: user.id, extension: ext });
    const signed = await createR2PresignedPutUrl({
      key,
      contentType: req.content_type,
      byteSize: req.byte_size,
    });

    return NextResponse.json(signed, { status: 200 });
  }

  const { data: invitation, error: invError } = await supabase
    .from("invitations")
    .select("id, owner_id, content_json, media_purged_at")
    .eq("id", req.invitation_id)
    .or(`owner_id.eq.${user.id},brand_owner_id.eq.${user.id}`)
    .maybeSingle();

  if (invError || !invitation) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }

  if (req.kind === "invitation_image") {
    if (req.slot === "gallery") {
      const content = parseInvitationContent(invitation.content_json);
      const existingPhotos = content.gallery.photos.length;
      const totalRequested = existingPhotos + req.pending_gallery_count + 1;

      if (totalRequested > MEDIA_LIMITS.MAX_GALLERY_PHOTOS) {
        return NextResponse.json(
          {
            error: {
              code: "GALLERY_LIMIT_EXCEEDED",
              message: `Batas maksimal ${MEDIA_LIMITS.MAX_GALLERY_PHOTOS} foto galeri telah tercapai.`,
            },
          },
          { status: 422 },
        );
      }
    }

    const ext =
      req.content_type === "image/png"
        ? "png"
        : req.content_type === "image/jpeg"
          ? "jpg"
          : "webp";
    const key = buildInvitationMediaKey({
      invitationId: invitation.id,
      slot: req.slot,
      extension: ext,
    });

    const signed = await createR2PresignedPutUrl({
      key,
      contentType: req.content_type,
      byteSize: req.byte_size,
    });

    return NextResponse.json(signed, { status: 200 });
  }

  const mp3Key = buildInvitationMediaKey({
    invitationId: invitation.id,
    slot: "bgm",
    extension: "mp3",
  });

  const signedMp3 = await createR2PresignedPutUrl({
    key: mp3Key,
    contentType: "audio/mpeg",
    byteSize: req.byte_size,
  });

  return NextResponse.json(signedMp3, { status: 200 });
}
