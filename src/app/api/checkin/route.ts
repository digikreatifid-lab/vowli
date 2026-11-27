import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { z } from "zod";
import { extractGuestQrUuid } from "@/lib/checkin/parseQr";
import { getClientIp } from "@/lib/http/clientIp";
import { hitRateLimit } from "@/lib/http/rateLimit";
import { createSupabaseAnonPublicClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";

const checkinRequestSchema = z.object({
  invitation_id: z.string().uuid(),
  checkin_key: z.string().uuid(),
  qr_payload: z.string().trim().min(8).max(120),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Payload JSON tidak valid." } },
      { status: 400 },
    );
  }

  const parsed = checkinRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Data pemindaian QR tidak valid." } },
      { status: 400 },
    );
  }

  const qrUuid = extractGuestQrUuid(parsed.data.qr_payload);
  if (!qrUuid) {
    return NextResponse.json(
      { error: { code: "INVALID_QR_PAYLOAD", message: "Format tiket QR Vowli tidak dikenali." } },
      { status: 400 },
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "CHECKIN_FORBIDDEN",
          message: "Fitur QR Check-in belum aktif atau kunci meja tamu tidak sesuai.",
        },
      },
      { status: 403 },
    );
  }

  const clientIp = getClientIp(request);
  const ipHash = crypto.createHash("sha256").update(`vowli-checkin:${clientIp}`).digest("hex");

  const allowed = await hitRateLimit(`checkin:${ipHash}`, 120, 60);
  if (!allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Batas pemindaian per menit terlampaui." } },
      { status: 429 },
    );
  }

  const supabase = createSupabaseAnonPublicClient();
  const { data, error } = await supabase.rpc("checkin_guest_by_qr", {
    p_invitation_id: parsed.data.invitation_id,
    p_checkin_key: parsed.data.checkin_key,
    p_qr_token: qrUuid,
  });

  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    const msg = error?.message ?? "";
    if (
      msg.includes("INVALID_CHECKIN_KEY") ||
      msg.includes("INVITATION_NOT_ACTIVE") ||
      msg.includes("QR_ADDON_NOT_ENABLED")
    ) {
      return NextResponse.json(
        {
          error: {
            code: "CHECKIN_FORBIDDEN",
            message: "Kunci pemindai tidak valid atau add-on QR Check-in belum aktif.",
          },
        },
        { status: 403 },
      );
    }
    if (msg.includes("GUEST_QR_NOT_FOUND")) {
      return NextResponse.json(
        { error: { code: "GUEST_NOT_FOUND", message: "Tiket tamu tidak ditemukan." } },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: { code: "CHECKIN_ERROR", message: "Gagal memproses check-in tamu." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ checkin: data }, { status: 200 });
}
