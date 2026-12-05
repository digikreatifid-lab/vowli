import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAgentKey } from "@/lib/agent/auth";
import { DEFAULT_THEME_ID } from "@/lib/constants";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { createDefaultInvitationContent, sanitizeSlug, slugSchema } from "@/lib/validators";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(20).optional(),
  bride_nick: z.string().trim().min(1).max(50),
  groom_nick: z.string().trim().min(1).max(50),
  theme_id: z.string().trim().min(3).max(60).default(DEFAULT_THEME_ID),
  slug: z.string().trim().optional(),
  tier: z.enum(["lite", "pro"]).default("lite"),
});

/**
 * Agent Karyawan: membuat akun customer (jika belum ada) + undangan draft.
 * Status tetap `draft`; aktivasi hanya lewat pembayaran yang dikonfirmasi pemilik di /admin.
 */
export async function POST(request: Request) {
  if (!verifyAgentKey(request)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kunci agent salah." } }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: { code: "SUPABASE_NOT_CONFIGURED", message: "Supabase belum aktif." } }, { status: 503 });
  }
  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Data tidak valid." } },
      { status: 400 },
    );
  }
  const d = parsed.data;
  const db = createSupabaseAdminClient();

  // Akun customer: pakai yang sudah ada, atau buat baru dengan sandi acak (dikembalikan sekali).
  let userId: string | null = null;
  let tempPassword: string | null = null;
  const { data: existing } = await db.from("profiles").select("id").eq("email", d.email).maybeSingle();
  if (existing) {
    userId = existing.id;
  } else {
    tempPassword = crypto.randomBytes(9).toString("base64url");
    const { data: created, error: createErr } = await db.auth.admin.createUser({
      email: d.email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { name: d.name, phone: d.phone ?? "" },
    });
    if (createErr || !created.user) {
      return NextResponse.json(
        { error: { code: "USER_CREATE_FAILED", message: createErr?.message ?? "Gagal membuat akun." } },
        { status: 500 },
      );
    }
    userId = created.user.id;
  }

  const baseSlug = sanitizeSlug(d.slug || `${d.bride_nick}-${d.groom_nick}`);
  const slug = d.slug
    ? baseSlug
    : slugSchema.safeParse(baseSlug).success
      ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
      : `undangan-${crypto.randomBytes(2).toString("hex")}`;
  if (!slugSchema.safeParse(slug).success) {
    return NextResponse.json({ error: { code: "INVALID_SLUG", message: "Slug tidak valid atau dilarang." } }, { status: 400 });
  }

  const content = createDefaultInvitationContent({ theme_id: d.theme_id });
  content.couple.bride.nick = d.bride_nick;
  content.couple.groom.nick = d.groom_nick;
  content.meta.og_title = `Undangan Pernikahan ${d.bride_nick} & ${d.groom_nick}`;

  const { data: inv, error } = await db
    .from("invitations")
    .insert({ owner_id: userId, slug, theme_id: d.theme_id, tier: d.tier, content_json: content })
    .select("id, slug, theme_id, tier, status, preview_token")
    .single();
  if (error || !inv) {
    return NextResponse.json(
      { error: { code: "CREATE_FAILED", message: error?.message ?? "Gagal membuat undangan." } },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { invitation: inv, owner_id: userId, email: d.email, temp_password: tempPassword },
    { status: 201 },
  );
}
