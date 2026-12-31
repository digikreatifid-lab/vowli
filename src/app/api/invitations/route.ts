import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { dbErrorResponse } from "@/lib/http/dbError";
import { z } from "zod";
import { DEFAULT_THEME_ID } from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import {
  createStarterInvitationContent,
  isoDateSchema,
  sanitizeSlug,
  slugSchema,
} from "@/lib/validators";

const createInvitationSchema = z.object({
  country: z.enum(["id", "my", "uk", "ae", "us", "sg"]).optional(),
  bride_nick: z.string().trim().min(1).max(50).default("Wulan"),
  groom_nick: z.string().trim().min(1).max(50).default("Brian"),
  theme_id: z.string().trim().min(3).max(60).default(DEFAULT_THEME_ID),
  hero_date: isoDateSchema.optional(),
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Mode lokal aktif." } },
      { status: 503 },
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

  const { data, error } = await supabase
    .from("invitations")
    .select(
      "id, slug, theme_id, tier, status, is_whitelabel, has_qr_checkin, preview_token, preview_expires_at, content_json, published_at, expires_at, renewal_count, media_purged_at, updated_at, created_at",
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return dbErrorResponse({
      code: "DB_ERROR",
      message: "Gagal memuat data. Coba muat ulang halaman.",
      error: error,
      status: 500,
      context: "api/invitations/route.ts DB_ERROR",
    });
  }

  return NextResponse.json({ invitations: data ?? [] }, { status: 200 });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Mode lokal aktif." } },
      { status: 503 },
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

  let body: unknown = {};
  try {
    body = await readJsonBody(request);
  } catch {
    body = {};
  }

  const parsed = createInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Data pembuatan undangan tidak valid." } },
      { status: 400 },
    );
  }

  const { bride_nick, groom_nick, theme_id, hero_date, country } = parsed.data;
  const baseSlug = sanitizeSlug(`${bride_nick}-${groom_nick}`) || "undangan-kami";
  const suffix = crypto.randomBytes(2).toString("hex");
  const candidateSlug = slugSchema.safeParse(baseSlug).success
    ? `${baseSlug}-${suffix}`
    : `undangan-${suffix}`;

  const initialContent = createStarterInvitationContent({ theme_id, bride_nick, groom_nick, hero_date, country });

  const { data, error } = await supabase
    .from("invitations")
    .insert({
      owner_id: user.id,
      slug: candidateSlug,
      theme_id,
      content_json: initialContent,
    })
    .select(
      "id, slug, theme_id, tier, status, preview_token, preview_expires_at, content_json, published_at, expires_at, renewal_count, updated_at",
    )
    .single();

  if (error || !data) {
    if (error?.message?.includes("DRAFT_LIMIT_REACHED")) {
      return NextResponse.json(
        {
          error: {
            code: "DRAFT_LIMIT_REACHED",
            message: "Draf Anda sudah 100. Hapus draf lama dulu sebelum membuat yang baru.",
          },
        },
        { status: 422 },
      );
    }
    return NextResponse.json(
      { error: { code: "CREATE_FAILED", message: "Gagal membuat undangan. Coba lagi." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ invitation: data }, { status: 201 });
}
