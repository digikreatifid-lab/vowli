import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { dbErrorResponse } from "@/lib/http/dbError";
import { z } from "zod";
import { detectTierViolations } from "@/lib/payments/pricing";
import { parseTier, TIER_RANK } from "@/lib/tiers";
import { isAllowedInvitationMediaUrl } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import {
  invitationContentSchema,
  parseInvitationContent,
  slugSchema,
  validateInvitationUpdateLocks,
} from "@/lib/validators";
import type { InvitationContentJSON } from "@/types/invitation";

const patchInvitationSchema = z.object({
  slug: slugSchema,
  theme_id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  content_json: invitationContentSchema,
});

function verifyAllMediaBelongsToInvitation(
  content: InvitationContentJSON,
  invitationId: string,
): boolean {
  const singleUrls: Array<string | null> = [
    content.bgm.custom_mp3_url,
    content.cover.photo_url,
    content.quote.photo_url,
    content.couple.bride.photo_url,
    content.couple.groom.photo_url,
    content.love_story.photo_url,
    content.gifts.personal_qris.image_url,
    content.closing.photo_url,
    ...content.gallery.photos,
  ];

  return singleUrls.every((url) => isAllowedInvitationMediaUrl(url, invitationId));
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Mode lokal aktif." } },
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

  const { data, error } = await supabase
    .from("invitations")
    .select("*")
    .eq("id", id)
    .or(`owner_id.eq.${user.id},brand_owner_id.eq.${user.id}`)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }

  return NextResponse.json({ invitation: data }, { status: 200 });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Mode lokal aktif." } },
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

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Payload JSON tidak valid." } },
      { status: 400 },
    );
  }

  const parsed = patchInvitationSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Konten undangan tidak valid.";
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: firstIssue } },
      { status: 400 },
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("invitations")
    .select("id, owner_id, slug, published_at, content_json, tier, status")
    .eq("id", id)
    .or(`owner_id.eq.${user.id},brand_owner_id.eq.${user.id}`)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json(
      { error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } },
      { status: 404 },
    );
  }

  const currentContent = parseInvitationContent(existing.content_json);
  // Negara terkunci sesuai web tempat undangan dibuat (harga dan mata uang berbeda tiap negara).
  parsed.data.content_json = {
    ...parsed.data.content_json,
    meta: { ...parsed.data.content_json.meta, country: currentContent.meta.country },
  };
  const lockCheck = validateInvitationUpdateLocks({
    publishedAt: existing.published_at,
    currentSlug: existing.slug,
    nextSlug: parsed.data.slug,
    currentContent,
    nextContent: parsed.data.content_json,
  });

  if (!lockCheck.ok) {
    return NextResponse.json(
      { error: { code: lockCheck.code, message: lockCheck.message } },
      { status: 409 },
    );
  }

  // Undangan aktif tidak boleh dipasangi fitur di atas paketnya (mis. tema Gold pada paket Pro,
  // atau tema Pro / MP3 kustom / video galeri pada paket Lite).
  const existingTier = parseTier(existing.tier);
  if (existing.status === "active" && TIER_RANK[existingTier] < TIER_RANK.gold) {
    const proIssues = detectTierViolations(
      { ...parsed.data.content_json, theme_id: parsed.data.theme_id },
      existingTier,
    );
    if (proIssues.length > 0) {
      return NextResponse.json(
        {
          error: {
            code: "TIER_FEATURE_LOCKED",
            message: `${proIssues[0]} Upgrade paket untuk memakainya.`,
          },
        },
        { status: 403 },
      );
    }
  }

  if (!verifyAllMediaBelongsToInvitation(parsed.data.content_json, existing.id)) {
    return NextResponse.json(
      {
        error: {
          code: "UNTRUSTED_MEDIA_URL",
          message: "URL media hanya boleh berasal dari bucket penyimpanan resmi undangan ini.",
        },
      },
      { status: 400 },
    );
  }

  const { data: updated, error: updateError } = await supabase
    .from("invitations")
    .update({
      slug: parsed.data.slug,
      theme_id: parsed.data.theme_id,
      content_json: parsed.data.content_json,
    })
    .eq("id", existing.id)
    .or(`owner_id.eq.${user.id},brand_owner_id.eq.${user.id}`)
    .select("id, slug, theme_id, status, updated_at")
    .single();

  if (updateError) {
    const msg = updateError.message || "";
    if (msg.includes("SLUG_LOCKED")) {
      return NextResponse.json(
        { error: { code: "SLUG_LOCKED", message: "Slug URL terkunci permanen setelah publikasi." } },
        { status: 409 },
      );
    }
    if (msg.includes("COUPLE_NAME_LOCKED")) {
      return NextResponse.json(
        {
          error: {
            code: "COUPLE_NAME_LOCKED",
            message: "Batas koreksi nama lengkap mempelai (7 hari) telah berakhir.",
          },
        },
        { status: 409 },
      );
    }
    if (msg.includes("TIER_FEATURE_LOCKED")) {
      return NextResponse.json(
        {
          error: {
            code: "TIER_FEATURE_LOCKED",
            message: "Fitur ini tidak termasuk paket undangan Anda. Upgrade paket untuk memakainya.",
          },
        },
        { status: 403 },
      );
    }
    if (msg.includes("SLUG_RESERVED")) {
      return NextResponse.json(
        { error: { code: "SLUG_RESERVED", message: "Alamat URL ini dipakai sistem. Pilih alamat lain." } },
        { status: 409 },
      );
    }
    if (updateError.code === "23505") {
      return NextResponse.json(
        { error: { code: "SLUG_TAKEN", message: "Slug URL ini sudah dipakai pasangan lain." } },
        { status: 409 },
      );
    }
    return dbErrorResponse({
      code: "UPDATE_FAILED",
      message: "Gagal menyimpan perubahan. Coba lagi.",
      error: updateError,
      status: 500,
      context: "api/invitations/[id]/route.ts UPDATE_FAILED",
    });
  }

  return NextResponse.json({ invitation: updated }, { status: 200 });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Mode lokal aktif." } },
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

  const { error } = await supabase
    .from("invitations")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id)
    .eq("status", "draft");

  if (error) {
    return NextResponse.json(
      { error: { code: "DELETE_FAILED", message: "Hanya draf yang dapat dihapus." } },
      { status: 400 },
    );
  }

  return NextResponse.json({ deleted: true }, { status: 200 });
}
