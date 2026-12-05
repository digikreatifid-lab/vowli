import { NextResponse } from "next/server";
import { verifyAgentKey } from "@/lib/agent/auth";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { isAllowedInvitationMediaUrl } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { invitationContentSchema, parseInvitationContent } from "@/lib/validators";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Gabung objek secara rekursif; array dan nilai lain diganti utuh. */
function deepMerge(base: unknown, patch: unknown): unknown {
  if (isRecord(base) && isRecord(patch)) {
    const out: Record<string, unknown> = { ...base };
    for (const [k, v] of Object.entries(patch)) out[k] = deepMerge(base[k], v);
    return out;
  }
  return patch;
}

/** Agent Karyawan: mengisi/ubah content_json (patch parsial) pada undangan draft atau aktif. */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyAgentKey(request)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kunci agent salah." } }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: { code: "SUPABASE_NOT_CONFIGURED", message: "Supabase belum aktif." } }, { status: 503 });
  }
  const { id } = await context.params;
  const body: unknown = await readJsonBody(request).catch(() => null);
  if (!isRecord(body) || !isRecord(body.content_patch)) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "content_patch wajib berupa objek." } }, { status: 400 });
  }

  const db = createSupabaseAdminClient();
  const { data: inv } = await db.from("invitations").select("id, content_json").eq("id", id).maybeSingle();
  if (!inv) {
    return NextResponse.json({ error: { code: "INVITATION_NOT_FOUND", message: "Undangan tidak ditemukan." } }, { status: 404 });
  }

  const merged = deepMerge(parseInvitationContent(inv.content_json), body.content_patch);
  const parsed = invitationContentSchema.safeParse(merged);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Konten tidak valid." } },
      { status: 400 },
    );
  }
  const c = parsed.data;
  const urls = [
    c.bgm.custom_mp3_url, c.cover.photo_url, c.quote.photo_url, c.couple.bride.photo_url,
    c.couple.groom.photo_url, c.love_story.photo_url, c.gifts.personal_qris.image_url,
    c.closing.photo_url, ...c.gallery.photos,
  ];
  if (!urls.every((u) => isAllowedInvitationMediaUrl(u, id))) {
    return NextResponse.json({ error: { code: "UNTRUSTED_MEDIA_URL", message: "URL media bukan dari bucket undangan ini." } }, { status: 400 });
  }

  const update: { content_json: typeof c; theme_id?: string } = { content_json: c };
  if (c.theme_id) update.theme_id = c.theme_id;
  const { error } = await db.from("invitations").update(update).eq("id", id);
  if (error) {
    return NextResponse.json({ error: { code: "DB_ERROR", message: error.message } }, { status: 500 });
  }
  return NextResponse.json({ updated: true }, { status: 200 });
}
