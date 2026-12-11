import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp } from "@/lib/http/clientIp";
import { hitRateLimits } from "@/lib/http/rateLimit";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { normalizeIndonesianPhone } from "@/lib/format";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

const utmValue = z.string().trim().max(80).optional();
const bodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(6).max(30),
  interest: z.enum(["pengantin", "wo", "lainnya"]).default("pengantin"),
  wedding_date: z.string().trim().max(40).optional(),
  message: z.string().trim().max(500).optional(),
  // Kolom jebakan untuk bot: manusia tidak melihatnya, jadi harus kosong.
  website: z.string().max(200).optional(),
  utm: z
    .object({
      source: utmValue,
      medium: utmValue,
      campaign: utmValue,
      content: utmValue,
      fbclid: z.boolean().optional(),
      voucher: utmValue,
    })
    .optional(),
});

/**
 * Menyimpan calon pelanggan dari form "Tanya via WA" di halaman depan.
 * Tidak perlu login. Dibatasi per IP, nomor yang sama hanya menaikkan hitungan kontak.
 */
export async function POST(request: Request) {
  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Nama dan nomor WhatsApp wajib diisi." } },
      { status: 400 },
    );
  }
  const req = parsed.data;

  // Bot: pura-pura berhasil, tidak menyimpan apa pun.
  if (req.website) return NextResponse.json({ ok: true }, { status: 200 });

  const phone = normalizeIndonesianPhone(req.phone);
  if (!phone) {
    return NextResponse.json(
      { error: { code: "INVALID_PHONE", message: "Nomor WhatsApp belum benar, contoh: 081234567890." } },
      { status: 400 },
    );
  }

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ ok: true, stored: false }, { status: 200 });
  }

  const ipHash = crypto.createHash("sha256").update(`vowli-lead:${getClientIp(request)}`).digest("hex");
  const limit = await hitRateLimits([
    { key: `lead:${ipHash}:10m`, max: 6, windowSeconds: 600 },
    { key: `lead:${ipHash}:1d`, max: 20, windowSeconds: 86_400 },
  ]);
  if (!limit.ok) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Terlalu banyak percobaan. Silakan chat WhatsApp langsung." } },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const admin = createSupabaseAdminClient();
  const now = new Date().toISOString();
  const { data: existing } = await admin
    .from("leads")
    .select("id, contact_count")
    .eq("phone", phone)
    .maybeSingle();

  if (existing) {
    await admin
      .from("leads")
      .update({
        contact_count: existing.contact_count + 1,
        last_contact_at: now,
        ...(req.message ? { message: req.message } : {}),
        ...(req.wedding_date ? { wedding_date: req.wedding_date } : {}),
      })
      .eq("id", existing.id);
    return NextResponse.json({ ok: true, stored: true }, { status: 200 });
  }

  const { error } = await admin.from("leads").insert({
    name: req.name,
    phone,
    interest: req.interest,
    wedding_date: req.wedding_date || null,
    message: req.message || null,
    source: "landing_wa",
    utm: (req.utm ?? {}) as Record<string, string | boolean | undefined>,
    last_contact_at: now,
  });
  if (error) {
    // Jangan menghalangi calon pelanggan menghubungi WA bila penyimpanan gagal.
    return NextResponse.json({ ok: true, stored: false }, { status: 200 });
  }
  return NextResponse.json({ ok: true, stored: true }, { status: 201 });
}
