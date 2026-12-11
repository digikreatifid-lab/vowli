import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { hitRateLimits } from "@/lib/http/rateLimit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().max(120).default(""),
});

function generatePassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(10);
  let out = "";
  for (let i = 0; i < 10; i += 1) out += alphabet[bytes[i]! % alphabet.length];
  return out;
}

/**
 * WO menyerahkan undangan white-label yang sudah aktif ke akun klien.
 * Kepemilikan pindah ke klien; brand WO tetap tampil (brand_owner_id) dan WO
 * hanya dapat membaca undangan tersebut.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Fitur ini hanya untuk mode cloud." } },
      { status: 503 },
    );
  }
  const { id } = await context.params;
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

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Email klien tidak valid." } },
      { status: 400 },
    );
  }
  const req = parsed.data;

  const limit = await hitRateLimits([
    { key: `handover:u:${user.id}:1h`, max: 30, windowSeconds: 3600 },
  ]);
  if (!limit.ok) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Terlalu banyak serah-terima. Coba lagi nanti." } },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const { data: inv } = await supabase
    .from("invitations")
    .select("id, slug, status, is_whitelabel, owner_id")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!inv) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }
  if (!inv.is_whitelabel || inv.status !== "active") {
    return NextResponse.json(
      {
        error: {
          code: "NOT_ELIGIBLE",
          message: "Hanya undangan klien yang sudah aktif lewat kuota WO yang bisa diserahkan.",
        },
      },
      { status: 422 },
    );
  }

  const { data: reseller } = await supabase
    .from("reseller_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!reseller) {
    return NextResponse.json(
      { error: { code: "NOT_RESELLER", message: "Fitur ini khusus akun Wedding Organizer." } },
      { status: 403 },
    );
  }
  if (user.email && user.email.toLowerCase() === req.email) {
    return NextResponse.json(
      { error: { code: "SAME_ACCOUNT", message: "Gunakan email klien, bukan email akun WO." } },
      { status: 422 },
    );
  }

  const admin = createSupabaseAdminClient();
  const password = generatePassword();
  let clientId: string | null = null;
  let accountCreated = true;

  const created = await admin.auth.admin.createUser({
    email: req.email,
    password,
    email_confirm: true,
    user_metadata: { name: req.name || "Klien Vowli" },
  });
  if (created.error || !created.data.user) {
    const msg = created.error?.message ?? "";
    if (/already|registered|exists/i.test(msg)) {
      accountCreated = false;
      for (let page = 1; page <= 10 && !clientId; page += 1) {
        const list = await admin.auth.admin.listUsers({ page, perPage: 200 });
        const hit = list.data?.users.find((u) => u.email?.toLowerCase() === req.email);
        if (hit) clientId = hit.id;
        if (!list.data || list.data.users.length < 200) break;
      }
    }
    if (!clientId) {
      return NextResponse.json(
        { error: { code: "ACCOUNT_FAILED", message: "Gagal menyiapkan akun klien." } },
        { status: 500 },
      );
    }
  } else {
    clientId = created.data.user.id;
  }

  const { error: moveError } = await admin
    .from("invitations")
    .update({ owner_id: clientId, brand_owner_id: user.id })
    .eq("id", inv.id)
    .eq("owner_id", user.id);
  if (moveError) {
    return NextResponse.json(
      { error: { code: "HANDOVER_FAILED", message: "Gagal memindahkan undangan. Coba lagi." } },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { slug: inv.slug, email: req.email, password: accountCreated ? password : null, accountCreated },
    { status: 200 },
  );
}
