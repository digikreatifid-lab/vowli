import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { getPublicInvitationBySlug } from "@/lib/invitations/public";
import { getClientIp } from "@/lib/http/clientIp";
import { hitRateLimits } from "@/lib/http/rateLimit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { tierHasRsvp } from "@/lib/tiers";
import { buildInvitationMediaKey, isR2Configured, putR2Object } from "@/lib/r2";
import { VOICE_MAX_BYTES, looksLikeAudio, voiceEnabled, voiceExtension } from "@/lib/rsvp/voice";
import { rsvpSubmitSchema } from "@/lib/validators";

const RSVP_MAX_PER_MINUTE = 5;
const RSVP_WINDOW_SECONDS = 60;
// Batas kedua per undangan, tidak bergantung pada IP (tetap menahan spam walau IP dipalsukan).
const RSVP_MAX_PER_INVITATION_PER_10_MIN = 60;
const RSVP_INVITATION_WINDOW_SECONDS = 600;
// Voice note memakai penyimpanan R2, jadi dibatasi lebih ketat daripada ucapan teks.
const VOICE_MAX_PER_IP_PER_10_MIN = 3;
const VOICE_MAX_PER_INVITATION_PER_DAY = 40;

function hashClientIp(request: Request): string {
  const rawIp = getClientIp(request);
  return crypto.createHash("sha256").update(`vowli-rsvp:${rawIp}`).digest("hex");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const { invitation, initialRsvps } = await getPublicInvitationBySlug(slug);

  // Payment Gate Anti-Curang: Tolak HTTP 403 selama status !== 'active'
  if (!invitation || invitation.status !== "active") {
    return NextResponse.json(
      {
        error: {
          code: "INVITATION_NOT_ACTIVE",
          message: "Buku Tamu terkunci hingga undangan dibayar dan diaktifkan.",
        },
      },
      { status: 403 },
    );
  }

  if (!tierHasRsvp(invitation.tier)) {
    return NextResponse.json(
      { error: { code: "RSVP_TIER_LOCKED", message: "Buku Tamu hanya tersedia di paket Pro, Gold, dan Minimalist." } },
      { status: 403 },
    );
  }

  return NextResponse.json({ rsvps: initialRsvps }, { status: 200 });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const normalizedSlug = slug.trim().toLowerCase();
  const ipHash = hashClientIp(request);

  const limit = await hitRateLimits([
    { key: `rsvp:${ipHash}`, max: RSVP_MAX_PER_MINUTE, windowSeconds: RSVP_WINDOW_SECONDS },
    {
      key: `rsvp-inv:${normalizedSlug}`,
      max: RSVP_MAX_PER_INVITATION_PER_10_MIN,
      windowSeconds: RSVP_INVITATION_WINDOW_SECONDS,
    },
  ]);
  if (!limit.ok) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Terlalu banyak pengiriman ucapan. Silakan tunggu 1 menit.",
        },
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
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

  const parsed = rsvpSubmitSchema.safeParse(body);
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message ?? "Data RSVP belum sesuai.";
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: firstMsg } },
      { status: 400 },
    );
  }

  if (!isSupabaseConfigured()) {
    if (normalizedSlug === "citra-dimas") {
      return NextResponse.json(
        {
          rsvp: {
            id: `local-${Date.now()}`,
            guest_name: parsed.data.guest_name,
            attendance: parsed.data.attendance,
            pax: parsed.data.pax,
            message: parsed.data.message,
            created_at: new Date().toISOString(),
          },
        },
        { status: 201 },
      );
    }

    return NextResponse.json(
      {
        error: {
          code: "INVITATION_NOT_ACTIVE",
          message: "Buku Tamu terkunci hingga undangan dibayar dan diaktifkan.",
        },
      },
      { status: 403 },
    );
  }

  const { invitation: target } = await getPublicInvitationBySlug(normalizedSlug);
  if (target && target.status === "active" && !tierHasRsvp(target.tier)) {
    return NextResponse.json(
      { error: { code: "RSVP_TIER_LOCKED", message: "Buku Tamu hanya tersedia di paket Pro, Gold, dan Minimalist." } },
      { status: 403 },
    );
  }

  // submit_rsvp hanya bisa dipanggil server (migration 36), supaya rate limit di atas
  // tidak bisa dilewati dengan memanggil RPC Supabase langsung.
  const supabase = createSupabaseAdminClient();
  const { data: created, error } = await supabase.rpc("submit_rsvp", {
    p_slug: normalizedSlug,
    p_guest_name: parsed.data.guest_name,
    p_attendance: parsed.data.attendance,
    p_pax: parsed.data.pax,
    p_message: parsed.data.message,
    p_ip_hash: ipHash,
  });

  if (error || !created || typeof created !== "object" || Array.isArray(created)) {
    const errMsg = error?.message ?? "";
    if (errMsg.includes("INVITATION_NOT_ACTIVE") || errMsg.includes("RSVP_DISABLED")) {
      return NextResponse.json(
        {
          error: {
            code: errMsg.includes("RSVP_DISABLED") ? "RSVP_DISABLED" : "INVITATION_NOT_ACTIVE",
            message: "Buku Tamu belum aktif untuk undangan ini.",
          },
        },
        { status: 403 },
      );
    }

    return NextResponse.json(
      { error: { code: "SUBMIT_FAILED", message: "Gagal menyimpan konfirmasi kehadiran." } },
      { status: 500 },
    );
  }

  // Pilihan makanan disimpan terpisah; bila kolom belum ada (migrasi 41 belum dijalankan) diabaikan.
  const createdId = (created as { id?: string }).id;
  if (parsed.data.dietary && createdId) {
    const { error: dietErr } = await supabase.from("rsvps").update({ dietary: parsed.data.dietary }).eq("id", createdId);
    if (dietErr) console.warn("[rsvp] dietary tidak tersimpan:", dietErr.message);
  }

  // Voice note tamu (opsional). Gagal menyimpan suara tidak membatalkan ucapan yang sudah masuk.
  let voiceSaved = false;
  const voice = parsed.data.voice;
  if (voice && createdId && target && (target.content_json ? voiceEnabled(target.content_json) : false) && isR2Configured()) {
    try {
      const voiceLimit = await hitRateLimits([
        { key: `rsvp-voice:${ipHash}`, max: VOICE_MAX_PER_IP_PER_10_MIN, windowSeconds: 600 },
        { key: `rsvp-voice-inv:${normalizedSlug}`, max: VOICE_MAX_PER_INVITATION_PER_DAY, windowSeconds: 86_400 },
      ]);
      const bytes = new Uint8Array(Buffer.from(voice.data, "base64"));
      if (voiceLimit.ok && bytes.byteLength <= VOICE_MAX_BYTES && looksLikeAudio(voice.mime, bytes)) {
        const key = buildInvitationMediaKey({
          invitationId: target.id,
          slot: "voice",
          extension: voiceExtension(voice.mime),
        });
        await putR2Object({ key, contentType: voice.mime, body: bytes });
        const { error: voiceErr } = await supabase.from("rsvp_voices").insert({
          rsvp_id: createdId,
          invitation_id: target.id,
          object_key: key,
          seconds: voice.seconds,
          size_bytes: bytes.byteLength,
        });
        if (voiceErr) console.warn("[rsvp] voice note tidak tersimpan:", voiceErr.message);
        else voiceSaved = true;
      }
    } catch (err) {
      console.warn("[rsvp] voice note gagal:", err instanceof Error ? err.message : err);
    }
  }

  return NextResponse.json({ rsvp: created, voice_saved: voiceSaved }, { status: 201 });
}
