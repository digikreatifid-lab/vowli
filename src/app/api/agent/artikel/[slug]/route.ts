import { NextResponse } from "next/server";
import { verifyZoeyKey } from "@/lib/agent/zoeyAuth";
import { SLUG_RE, zoeyDraftSchema } from "@/lib/blog/schema";
import { resolvePublishFields } from "@/lib/blog/zoeyPublish";
import { hitRateLimit } from "@/lib/http/rateLimit";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

const notFound = () => NextResponse.json({ error: { code: "NOT_FOUND", message: "Draf tidak ditemukan." } }, { status: 404 });

/**
 * Zoey merevisi draf, dan bila `publish: true` (dan diizinkan pemilik) menerbitkannya. Hanya artikel berstatus `draft`
 * yang bisa diubah; artikel yang sudah terbit tidak tersentuh dari jalur ini.
 */
export async function PUT(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  if (!verifyZoeyKey(request)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kunci agent salah." } }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: { code: "SUPABASE_NOT_CONFIGURED", message: "Supabase belum aktif." } }, { status: 503 });
  }
  const { slug } = await ctx.params;
  if (!SLUG_RE.test(slug)) return notFound();
  if (!(await hitRateLimit("zoey:artikel:write", 60, 3600))) {
    return NextResponse.json({ error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan. Coba lagi nanti." } }, { status: 429 });
  }
  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = zoeyDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Data artikel tidak valid." } },
      { status: 400 },
    );
  }
  const { publish, publish_at, ...fields } = parsed.data;
  // Revisi biasa tidak mengubah status; status berubah hanya saat publish: true.
  let statePatch: Record<string, unknown> = {};
  if (publish) {
    const state = await resolvePublishFields({ publish, publish_at });
    if (state instanceof NextResponse) return state;
    statePatch = state;
  }
  const { data, error } = await createSupabaseAdminClient()
    .from("articles")
    .update({ ...fields, ...statePatch })
    .eq("slug", slug)
    .eq("status", "draft")
    .select("id, slug, title, status, published_at, updated_at")
    .maybeSingle();
  if (error) {
    const dup = error.code === "23505";
    return NextResponse.json(
      { error: { code: dup ? "SLUG_TAKEN" : "DB_ERROR", message: dup ? "Alamat artikel sudah dipakai." : "Gagal menyimpan artikel." } },
      { status: dup ? 409 : 500 },
    );
  }
  if (!data) return notFound();
  return NextResponse.json({ article: data });
}
