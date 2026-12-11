import { NextResponse } from "next/server";
import { verifyZoeyKey } from "@/lib/agent/zoeyAuth";
import { zoeyDraftSchema } from "@/lib/blog/schema";
import { hitRateLimit } from "@/lib/http/rateLimit";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";

const forbidden = () => NextResponse.json({ error: { code: "FORBIDDEN", message: "Kunci agent salah." } }, { status: 403 });

/** Zoey melihat daftar artikelnya (tanpa isi) untuk menghindari slug ganda. */
export async function GET(request: Request) {
  if (!verifyZoeyKey(request)) return forbidden();
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: { code: "SUPABASE_NOT_CONFIGURED", message: "Supabase belum aktif." } }, { status: 503 });
  }
  const { data, error } = await createSupabaseAdminClient()
    .from("articles")
    .select("id, slug, lang, title, status, published_at, updated_at")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error) {
    return NextResponse.json({ error: { code: "DB_ERROR", message: "Gagal memuat artikel." } }, { status: 500 });
  }
  return NextResponse.json({ articles: data ?? [] });
}

/**
 * Zoey membuat artikel DRAF. Status selalu `draft`: tayang hanya setelah pemilik menekan Terbitkan di /admin → Artikel.
 */
export async function POST(request: Request) {
  if (!verifyZoeyKey(request)) return forbidden();
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: { code: "SUPABASE_NOT_CONFIGURED", message: "Supabase belum aktif." } }, { status: 503 });
  }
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
  const { data, error } = await createSupabaseAdminClient()
    .from("articles")
    .insert({ ...parsed.data, status: "draft", published_at: null })
    .select("id, slug, title, status, updated_at")
    .single();
  if (error || !data) {
    const dup = error?.code === "23505";
    return NextResponse.json(
      { error: { code: dup ? "SLUG_TAKEN" : "DB_ERROR", message: dup ? "Alamat artikel sudah dipakai." : "Gagal menyimpan artikel." } },
      { status: dup ? 409 : 500 },
    );
  }
  return NextResponse.json({ article: data }, { status: 201 });
}
